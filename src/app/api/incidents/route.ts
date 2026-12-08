import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ISSUE_TYPES } from "@/lib/constants";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const isSr = user.role === "SENIOR_RESIDENT" || user.role === "ADMIN";
    const where = isSr
      ? {}
      : {
          OR: [
            { reporterId: user.id },
            { loan: { borrowerId: user.id } },
            { loan: { ownerId: user.id } },
          ],
        };

    const incidents = await prisma.incidentReport.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        reporter: {
          select: {
            id: true,
            nim: true,
            fullName: true,
            dormBuilding: true,
            roomNumber: true,
            whatsappNumber: true,
          },
        },
        assignedSr: {
          select: {
            id: true,
            nim: true,
            fullName: true,
            dormBuilding: true,
            roomNumber: true,
          },
        },
        loan: {
          include: {
            asset: true,
            borrower: {
              select: {
                id: true,
                nim: true,
                fullName: true,
                dormBuilding: true,
                roomNumber: true,
                whatsappNumber: true,
                isClearanceLocked: true,
                trustScore: true,
              },
            },
            owner: {
              select: {
                id: true,
                nim: true,
                fullName: true,
                dormBuilding: true,
                roomNumber: true,
                whatsappNumber: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json({ incidents });
  } catch (error) {
    console.error("GET /api/incidents error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil daftar laporan insiden." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const body = await req.json();
    const { loanId, issueType, description, evidencePhotoUrl } = body as {
      loanId?: string;
      issueType?: string;
      description?: string;
      evidencePhotoUrl?: string;
    };

    if (!issueType || !ISSUE_TYPES.includes(issueType as (typeof ISSUE_TYPES)[number])) {
      return NextResponse.json({ error: "Jenis insiden tidak valid." }, { status: 400 });
    }

    if (!description || description.trim().length < 10) {
      return NextResponse.json(
        { error: "Deskripsi kendala atau kerusakan minimal 10 karakter." },
        { status: 400 }
      );
    }

    let linkedLoan = null;
    if (loanId) {
      linkedLoan = await prisma.loan.findUnique({
        where: { id: loanId },
        include: { asset: true },
      });
      if (!linkedLoan) {
        return NextResponse.json(
          { error: "Transaksi pinjaman yang dirujuk tidak ditemukan." },
          { status: 404 }
        );
      }
    }

    const sr = await prisma.user.findFirst({
      where: {
        role: { in: ["SENIOR_RESIDENT", "ADMIN"] },
      },
      orderBy: { createdAt: "asc" },
    });

    const incident = await prisma.$transaction(async (tx) => {
      const created = await tx.incidentReport.create({
        data: {
          loanId: linkedLoan ? linkedLoan.id : null,
          reporterId: user.id,
          assignedSrId: sr?.id ?? null,
          issueType,
          description: description.trim(),
          evidencePhotoUrl: evidencePhotoUrl?.trim() || null,
          resolutionStatus: "OPEN",
        },
      });

      if (linkedLoan) {
        await tx.loan.update({
          where: { id: linkedLoan.id },
          data: { status: "BERMASALAH" },
        });
        if (issueType === "RUSAK" || issueType === "HILANG") {
          await tx.asset.update({
            where: { id: linkedLoan.assetId },
            data: { status: "PERLU_PERBAIKAN" },
          });
        }
      }

      return created;
    });

    return NextResponse.json({ incident }, { status: 201 });
  } catch (error) {
    console.error("POST /api/incidents error:", error);
    return NextResponse.json(
      { error: "Gagal mengirim laporan insiden." },
      { status: 500 }
    );
  }
}
