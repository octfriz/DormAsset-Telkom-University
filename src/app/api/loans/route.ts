import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const scope = searchParams.get("scope") ?? "borrower";

    let where: Record<string, unknown> = {};
    if (scope === "borrower") {
      where = { borrowerId: user.id };
    } else if (scope === "owner") {
      where = { ownerId: user.id };
    } else if (scope === "mine") {
      where = { OR: [{ borrowerId: user.id }, { ownerId: user.id }] };
    } else if (scope === "sr_queue") {
      if (user.role !== "SENIOR_RESIDENT" && user.role !== "ADMIN") {
        return NextResponse.json(
          { error: "Akses antrean QC khusus untuk Senior Resident atau Admin." },
          { status: 403 }
        );
      }
      where = {
        tierPath: "MIDMAN_SR",
      };
    } else {
      where = { OR: [{ borrowerId: user.id }, { ownerId: user.id }] };
    }

    const loans = await prisma.loan.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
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
            trustScore: true,
            totalCompletedLoans: true,
            isClearanceLocked: true,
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
            trustScore: true,
            totalCompletedLoans: true,
          },
        },
        qcInspections: {
          orderBy: { inspectedAt: "asc" },
          include: {
            srInspector: {
              select: {
                id: true,
                fullName: true,
                nim: true,
                roomNumber: true,
              },
            },
          },
        },
        incidentReports: {
          orderBy: { createdAt: "desc" },
        },
        reviews: true,
      },
    });

    return NextResponse.json({ loans });
  } catch (error) {
    console.error("GET /api/loans error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data peminjaman." },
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

    if (user.isClearanceLocked) {
      return NextResponse.json(
        {
          error:
            "Akun Anda dibekukan sementara (Clearance Terkunci). Selesaikan laporan insiden di Pos Senior Resident sebelum meminjam barang baru.",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { assetId, purpose, durationHours } = body as {
      assetId?: string;
      purpose?: string;
      durationHours?: number;
    };

    if (!assetId) {
      return NextResponse.json({ error: "ID aset wajib diisi." }, { status: 400 });
    }

    if (!purpose || purpose.trim().length < 5) {
      return NextResponse.json(
        { error: "Alasan / tujuan peminjaman minimal 5 karakter." },
        { status: 400 }
      );
    }

    const asset = await prisma.asset.findUnique({ where: { id: assetId } });
    if (!asset) {
      return NextResponse.json({ error: "Aset tidak ditemukan." }, { status: 404 });
    }

    if (asset.ownerId === user.id) {
      return NextResponse.json(
        { error: "Anda tidak dapat meminjam barang milik Anda sendiri." },
        { status: 400 }
      );
    }

    if (asset.status !== "TERSEDIA") {
      return NextResponse.json(
        { error: "Barang ini sedang tidak tersedia untuk dipinjam." },
        { status: 400 }
      );
    }

    const existingDuplicate = await prisma.loan.findFirst({
      where: {
        assetId: asset.id,
        borrowerId: user.id,
        status: {
          in: [
            "MENUNGGU_PERSETUJUAN",
            "MENUNGGU_DROP_SR",
            "LOLOS_QC_SIAP_DIAMBIL",
            "SEDANG_DIPINJAM",
            "MENUNGGU_QC_KEMBALI",
          ],
        },
      },
    });

    if (existingDuplicate) {
      return NextResponse.json(
        { error: "Anda sudah memiliki pengajuan aktif untuk barang ini." },
        { status: 400 }
      );
    }

    const reqDuration = Math.min(
      Math.max(1, Number(durationHours ?? asset.maxDurationHours)),
      asset.maxDurationHours
    );

    const tierPath = asset.riskTier === "ELEKTRONIK" ? "MIDMAN_SR" : "MANDIRI";
    const startTime = new Date();
    const dueTime = new Date(startTime.getTime() + reqDuration * 60 * 60 * 1000);

    const loan = await prisma.loan.create({
      data: {
        assetId: asset.id,
        borrowerId: user.id,
        ownerId: asset.ownerId,
        tierPath,
        purpose: purpose.trim(),
        startTime,
        dueTime,
        status: "MENUNGGU_PERSETUJUAN",
      },
      include: {
        asset: true,
        borrower: true,
        owner: true,
      },
    });

    return NextResponse.json({ loan }, { status: 201 });
  } catch (error) {
    console.error("POST /api/loans error:", error);
    return NextResponse.json(
      { error: "Gagal mengajukan peminjaman." },
      { status: 500 }
    );
  }
}
