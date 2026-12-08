import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  ASSET_CATEGORIES,
  DORM_BUILDINGS,
  PUTRA_BUILDINGS,
  PUTRI_BUILDINGS,
} from "@/lib/constants";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") ?? "").trim().toLowerCase();
    const building = searchParams.get("building") ?? "ALL";
    const category = searchParams.get("category") ?? "ALL";
    const ownerId = searchParams.get("ownerId");
    const status = searchParams.get("status");

    const where: Record<string, unknown> = {};

    if (ownerId) {
      where.ownerId = ownerId;
    } else {
      // Catalog hides NONAKTIF by default unless explicitly requested
      if (status && status !== "ALL") {
        where.status = status;
      } else {
        where.status = { not: "NONAKTIF" };
      }
    }

    if (category && category !== "ALL") {
      where.category = category;
    }

    if (building && building !== "ALL") {
      if (building === "MY_DORM" && user) {
        where.dormBuilding = user.dormBuilding;
      } else if (building === "PUTRA") {
        where.dormBuilding = { in: [...PUTRA_BUILDINGS] };
      } else if (building === "PUTRI") {
        where.dormBuilding = { in: [...PUTRI_BUILDINGS] };
      } else {
        where.dormBuilding = building;
      }
    }

    const assets = await prisma.asset.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      include: {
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
            role: true,
          },
        },
        loans: {
          where: {
            status: {
              in: [
                "MENUNGGU_PERSETUJUAN",
                "MENUNGGU_DROP_SR",
                "LOLOS_QC_SIAP_DIAMBIL",
                "SEDANG_DIPINJAM",
                "MENUNGGU_QC_KEMBALI",
                "BERMASALAH",
              ],
            },
          },
          select: {
            id: true,
            status: true,
            borrowerId: true,
            dueTime: true,
          },
        },
      },
    });

    const filtered = q
      ? assets.filter(
          (a) =>
            a.name.toLowerCase().includes(q) ||
            a.category.toLowerCase().includes(q) ||
            (a.defectNotes ?? "").toLowerCase().includes(q) ||
            a.owner.fullName.toLowerCase().includes(q) ||
            a.dormBuilding.toLowerCase().includes(q)
        )
      : assets;

    return NextResponse.json({ assets: filtered });
  } catch (error) {
    console.error("GET /api/assets error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil daftar aset." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Anda harus login SSO terlebih dahulu." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      name,
      category,
      riskTier: requestedRiskTier,
      conditionInitial,
      defectNotes,
      maxDurationHours,
      photoUrl,
      dormBuilding,
    } = body as {
      name?: string;
      category?: string;
      riskTier?: string;
      conditionInitial?: string;
      defectNotes?: string;
      maxDurationHours?: number;
      photoUrl?: string;
      dormBuilding?: string;
    };

    if (!name || name.trim().length < 3) {
      return NextResponse.json(
        { error: "Nama barang minimal 3 karakter." },
        { status: 400 }
      );
    }

    if (!category || !ASSET_CATEGORIES.includes(category as (typeof ASSET_CATEGORIES)[number])) {
      return NextResponse.json(
        { error: "Kategori barang tidak valid." },
        { status: 400 }
      );
    }

    if (!conditionInitial || conditionInitial.trim().length < 2) {
      return NextResponse.json(
        { error: "Kondisi awal barang wajib diisi." },
        { status: 400 }
      );
    }

    if (!photoUrl || !photoUrl.trim()) {
      return NextResponse.json(
        { error: "Foto kondisi awal barang wajib diunggah." },
        { status: 400 }
      );
    }

    const duration = Number(maxDurationHours ?? 24);
    if (!Number.isFinite(duration) || duration < 1 || duration > 168) {
      return NextResponse.json(
        { error: "Durasi maksimal pinjam harus antara 1 hingga 168 jam." },
        { status: 400 }
      );
    }

    // Tiered risk enforcement: kategori Elektronik WAJIB ELEKTRONIK (Midman SR)
    const enforcedRiskTier =
      category === "Elektronik" || requestedRiskTier === "ELEKTRONIK"
        ? "ELEKTRONIK"
        : "UMUM";

    const building =
      dormBuilding && DORM_BUILDINGS.includes(dormBuilding as (typeof DORM_BUILDINGS)[number])
        ? dormBuilding
        : user.dormBuilding;

    const asset = await prisma.asset.create({
      data: {
        ownerId: user.id,
        name: name.trim(),
        category,
        riskTier: enforcedRiskTier,
        conditionInitial: conditionInitial.trim(),
        defectNotes: defectNotes?.trim() || null,
        maxDurationHours: Math.round(duration),
        photoUrl: photoUrl.trim(),
        status: "TERSEDIA",
        dormBuilding: building,
      },
      include: {
        owner: {
          select: {
            id: true,
            nim: true,
            fullName: true,
            dormBuilding: true,
            roomNumber: true,
            trustScore: true,
            totalCompletedLoans: true,
          },
        },
      },
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (error) {
    console.error("POST /api/assets error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan aset baru." },
      { status: 500 }
    );
  }
}
