import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const { id } = await params;
    const asset = await prisma.asset.findUnique({ where: { id } });
    if (!asset) {
      return NextResponse.json({ error: "Aset tidak ditemukan." }, { status: 404 });
    }

    if (asset.ownerId !== user.id && user.role !== "ADMIN" && user.role !== "SENIOR_RESIDENT") {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin mengubah aset ini." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { status, defectNotes, conditionInitial, maxDurationHours, name } = body as {
      status?: string;
      defectNotes?: string;
      conditionInitial?: string;
      maxDurationHours?: number;
      name?: string;
    };

    if (status) {
      if (
        !["TERSEDIA", "SEDANG_DIPINJAM", "PERLU_PERBAIKAN", "NONAKTIF"].includes(
          status
        )
      ) {
        return NextResponse.json({ error: "Status aset tidak valid." }, { status: 400 });
      }
      if (asset.status === "SEDANG_DIPINJAM" && status === "NONAKTIF") {
        return NextResponse.json(
          { error: "Aset sedang dipinjam sehingga tidak dapat dinonaktifkan." },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.asset.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(defectNotes !== undefined ? { defectNotes: defectNotes.trim() || null } : {}),
        ...(conditionInitial ? { conditionInitial: conditionInitial.trim() } : {}),
        ...(maxDurationHours ? { maxDurationHours: Number(maxDurationHours) } : {}),
        ...(name ? { name: name.trim() } : {}),
      },
    });

    return NextResponse.json({ asset: updated });
  } catch (error) {
    console.error("PATCH /api/assets/[id] error:", error);
    return NextResponse.json({ error: "Gagal memperbarui aset." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    const { id } = await params;
    const asset = await prisma.asset.findUnique({
      where: { id },
      include: {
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
        },
      },
    });

    if (!asset) {
      return NextResponse.json({ error: "Aset tidak ditemukan." }, { status: 404 });
    }

    if (asset.ownerId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Hanya pemilik aset yang dapat menghapus barang ini." },
        { status: 403 }
      );
    }

    if (asset.loans.length > 0) {
      return NextResponse.json(
        { error: "Aset masih memiliki transaksi aktif atau bermasalah." },
        { status: 400 }
      );
    }

    await prisma.asset.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/assets/[id] error:", error);
    return NextResponse.json({ error: "Gagal menghapus aset." }, { status: 500 });
  }
}
