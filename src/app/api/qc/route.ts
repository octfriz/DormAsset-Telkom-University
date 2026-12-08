import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    if (user.role !== "SENIOR_RESIDENT" && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Hanya Senior Resident atau Admin yang dapat melakukan Quality Check." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      loanId,
      stage,
      checkPhysicalBody,
      checkCablePower,
      checkCompleteness,
      qcPhotoUrl,
      result,
      notes,
    } = body as {
      loanId?: string;
      stage?: "AWAL" | "AKHIR";
      checkPhysicalBody?: boolean;
      checkCablePower?: boolean;
      checkCompleteness?: boolean;
      qcPhotoUrl?: string;
      result?: "LOLOS" | "GAGAL";
      notes?: string;
    };

    if (!loanId || (stage !== "AWAL" && stage !== "AKHIR")) {
      return NextResponse.json({ error: "Data tahap QC tidak valid." }, { status: 400 });
    }

    if (result !== "LOLOS" && result !== "GAGAL") {
      return NextResponse.json({ error: "Hasil QC harus LOLOS atau GAGAL." }, { status: 400 });
    }

    if (!qcPhotoUrl || !qcPhotoUrl.trim()) {
      return NextResponse.json(
        { error: "Foto bukti Quality Check wajib diunggah." },
        { status: 400 }
      );
    }

    if (
      result === "LOLOS" &&
      (!checkPhysicalBody || !checkCablePower || !checkCompleteness)
    ) {
      return NextResponse.json(
        {
          error:
            "Semua 3 poin checklist fisik, kabel/uji daya, dan kelengkapan harus tercentang untuk menyatakan LOLOS QC.",
        },
        { status: 400 }
      );
    }

    const loan = await prisma.loan.findUnique({
      where: { id: loanId },
      include: { asset: true },
    });

    if (!loan) {
      return NextResponse.json(
        { error: "Transaksi peminjaman tidak ditemukan." },
        { status: 404 }
      );
    }

    if (stage === "AWAL" && loan.status !== "MENUNGGU_DROP_SR") {
      return NextResponse.json(
        { error: "Barang tidak berada pada antrean QC Awal." },
        { status: 400 }
      );
    }

    if (stage === "AKHIR" && loan.status !== "MENUNGGU_QC_KEMBALI") {
      return NextResponse.json(
        { error: "Barang tidak berada pada antrean QC Kembali." },
        { status: 400 }
      );
    }

    const now = new Date();

    const output = await prisma.$transaction(async (tx) => {
      const qc = await tx.qcInspection.create({
        data: {
          loanId: loan.id,
          srInspectorId: user.id,
          stage,
          checkPhysicalBody: Boolean(checkPhysicalBody),
          checkCablePower: Boolean(checkCablePower),
          checkCompleteness: Boolean(checkCompleteness),
          qcPhotoUrl: qcPhotoUrl.trim(),
          result,
          notes: notes?.trim() || null,
          inspectedAt: now,
        },
      });

      if (stage === "AWAL") {
        if (result === "LOLOS") {
          await tx.loan.update({
            where: { id: loan.id },
            data: {
              status: "LOLOS_QC_SIAP_DIAMBIL",
              handoverPhotoUrl: qcPhotoUrl.trim(),
            },
          });
        } else {
          await tx.loan.update({
            where: { id: loan.id },
            data: { status: "DIBATALKAN_QC" },
          });
          await tx.asset.update({
            where: { id: loan.assetId },
            data: { status: "PERLU_PERBAIKAN" },
          });
        }
      } else {
        if (result === "LOLOS") {
          await tx.loan.update({
            where: { id: loan.id },
            data: {
              status: "SELESAI",
              returnedAt: loan.returnedAt ?? now,
              returnPhotoUrl: qcPhotoUrl.trim(),
            },
          });
          await tx.asset.update({
            where: { id: loan.assetId },
            data: { status: "TERSEDIA" },
          });
          await tx.user.update({
            where: { id: loan.borrowerId },
            data: { totalCompletedLoans: { increment: 1 } },
          });
        } else {
          await tx.loan.update({
            where: { id: loan.id },
            data: {
              status: "BERMASALAH",
              returnPhotoUrl: qcPhotoUrl.trim(),
            },
          });
          await tx.asset.update({
            where: { id: loan.assetId },
            data: { status: "PERLU_PERBAIKAN" },
          });
          await tx.incidentReport.create({
            data: {
              loanId: loan.id,
              reporterId: user.id,
              assignedSrId: user.id,
              issueType: "RUSAK",
              description:
                notes?.trim() ||
                "Kerusakan atau ketidaklengkapan komponen terdeteksi saat QC Pengembalian di Pos Senior Resident.",
              evidencePhotoUrl: qcPhotoUrl.trim(),
              resolutionStatus: "OPEN",
            },
          });
        }
      }

      return qc;
    });

    return NextResponse.json({ qcInspection: output }, { status: 201 });
  } catch (error) {
    console.error("POST /api/qc error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan hasil inspeksi Quality Check." },
      { status: 500 }
    );
  }
}
