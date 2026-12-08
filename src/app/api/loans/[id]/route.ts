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
    const body = await req.json();
    const { action, photoUrl } = body as {
      action?: string;
      photoUrl?: string;
    };

    const loan = await prisma.loan.findUnique({
      where: { id },
      include: { asset: true },
    });

    if (!loan) {
      return NextResponse.json(
        { error: "Transaksi peminjaman tidak ditemukan." },
        { status: 404 }
      );
    }

    const now = new Date();
    const durationMs = Math.max(
      60 * 60 * 1000,
      loan.dueTime.getTime() - loan.startTime.getTime()
    );

    if (action === "APPROVE") {
      if (loan.ownerId !== user.id) {
        return NextResponse.json(
          { error: "Hanya pemilik barang yang dapat menyetujui peminjaman." },
          { status: 403 }
        );
      }
      if (loan.status !== "MENUNGGU_PERSETUJUAN") {
        return NextResponse.json(
          { error: "Pengajuan ini tidak berada pada tahap menunggu persetujuan." },
          { status: 400 }
        );
      }
      if (loan.asset.status !== "TERSEDIA") {
        return NextResponse.json(
          { error: "Barang sedang tidak tersedia untuk disetujui." },
          { status: 400 }
        );
      }

      const nextStatus =
        loan.tierPath === "MIDMAN_SR" ? "MENUNGGU_DROP_SR" : "SEDANG_DIPINJAM";

      const updated = await prisma.$transaction(async (tx) => {
        await tx.asset.update({
          where: { id: loan.assetId },
          data: { status: "SEDANG_DIPINJAM" },
        });
        // Auto-reject any other waiting requests for this same asset
        await tx.loan.updateMany({
          where: {
            assetId: loan.assetId,
            id: { not: loan.id },
            status: "MENUNGGU_PERSETUJUAN",
          },
          data: { status: "DITOLAK" },
        });
        return tx.loan.update({
          where: { id: loan.id },
          data: {
            status: nextStatus,
            startTime: now,
            dueTime: new Date(now.getTime() + durationMs),
          },
          include: { asset: true, borrower: true, owner: true },
        });
      });

      return NextResponse.json({ loan: updated });
    }

    if (action === "REJECT") {
      if (loan.ownerId !== user.id) {
        return NextResponse.json(
          { error: "Hanya pemilik barang yang dapat menolak pengajuan." },
          { status: 403 }
        );
      }
      if (loan.status !== "MENUNGGU_PERSETUJUAN") {
        return NextResponse.json(
          { error: "Hanya pengajuan menunggu persetujuan yang bisa ditolak." },
          { status: 400 }
        );
      }
      const updated = await prisma.loan.update({
        where: { id: loan.id },
        data: { status: "DITOLAK" },
      });
      return NextResponse.json({ loan: updated });
    }

    if (action === "UPLOAD_HANDOVER_PHOTO") {
      if (loan.borrowerId !== user.id && loan.ownerId !== user.id) {
        return NextResponse.json(
          { error: "Anda bukan pihak dalam transaksi ini." },
          { status: 403 }
        );
      }
      if (loan.tierPath !== "MANDIRI" || loan.status !== "SEDANG_DIPINJAM") {
        return NextResponse.json(
          { error: "Foto serah terima awal hanya untuk jalur mandiri aktif." },
          { status: 400 }
        );
      }
      if (!photoUrl) {
        return NextResponse.json(
          { error: "Foto serah terima awal wajib diunggah." },
          { status: 400 }
        );
      }
      const updated = await prisma.loan.update({
        where: { id: loan.id },
        data: {
          handoverPhotoUrl: photoUrl,
          startTime: now,
          dueTime: new Date(now.getTime() + durationMs),
        },
      });
      return NextResponse.json({ loan: updated });
    }

    if (action === "CONFIRM_PICKUP") {
      if (loan.borrowerId !== user.id) {
        return NextResponse.json(
          { error: "Hanya peminjam yang dapat mengonfirmasi pengambilan barang." },
          { status: 403 }
        );
      }
      if (
        loan.tierPath !== "MIDMAN_SR" ||
        loan.status !== "LOLOS_QC_SIAP_DIAMBIL"
      ) {
        return NextResponse.json(
          { error: "Barang belum lolos QC atau belum siap diambil." },
          { status: 400 }
        );
      }
      const updated = await prisma.loan.update({
        where: { id: loan.id },
        data: {
          status: "SEDANG_DIPINJAM",
          startTime: now,
          dueTime: new Date(now.getTime() + durationMs),
        },
      });
      return NextResponse.json({ loan: updated });
    }

    if (action === "UPLOAD_RETURN_PHOTO") {
      if (loan.borrowerId !== user.id) {
        return NextResponse.json(
          { error: "Hanya peminjam yang mengunggah foto pengembalian." },
          { status: 403 }
        );
      }
      if (loan.tierPath !== "MANDIRI" || loan.status !== "SEDANG_DIPINJAM") {
        return NextResponse.json(
          { error: "Status pinjaman tidak sesuai untuk pengembalian mandiri." },
          { status: 400 }
        );
      }
      if (!photoUrl) {
        return NextResponse.json(
          { error: "Foto bukti pengembalian wajib diunggah." },
          { status: 400 }
        );
      }
      const updated = await prisma.loan.update({
        where: { id: loan.id },
        data: {
          returnPhotoUrl: photoUrl,
          returnedAt: now,
        },
      });
      return NextResponse.json({ loan: updated });
    }

    if (action === "CONFIRM_RETURN") {
      if (loan.ownerId !== user.id) {
        return NextResponse.json(
          { error: "Hanya pemilik barang yang dapat mengonfirmasi pengembalian." },
          { status: 403 }
        );
      }
      if (loan.tierPath !== "MANDIRI" || loan.status !== "SEDANG_DIPINJAM") {
        return NextResponse.json(
          { error: "Pinjaman tidak dalam tahap konfirmasi pengembalian." },
          { status: 400 }
        );
      }
      if (!loan.returnPhotoUrl) {
        return NextResponse.json(
          { error: "Peminjam belum mengunggah foto bukti pengembalian." },
          { status: 400 }
        );
      }

      const updated = await prisma.$transaction(async (tx) => {
        await tx.asset.update({
          where: { id: loan.assetId },
          data: { status: "TERSEDIA" },
        });
        await tx.user.update({
          where: { id: loan.borrowerId },
          data: { totalCompletedLoans: { increment: 1 } },
        });
        return tx.loan.update({
          where: { id: loan.id },
          data: {
            status: "SELESAI",
            returnedAt: loan.returnedAt ?? now,
          },
        });
      });

      return NextResponse.json({ loan: updated });
    }

    if (action === "DROP_RETURN_SR") {
      if (loan.borrowerId !== user.id) {
        return NextResponse.json(
          { error: "Hanya peminjam yang dapat menandai pengembalian ke Pos SR." },
          { status: 403 }
        );
      }
      if (loan.tierPath !== "MIDMAN_SR" || loan.status !== "SEDANG_DIPINJAM") {
        return NextResponse.json(
          { error: "Pinjaman tidak sedang aktif pada jalur Pos SR." },
          { status: 400 }
        );
      }

      const updated = await prisma.loan.update({
        where: { id: loan.id },
        data: {
          status: "MENUNGGU_QC_KEMBALI",
          returnedAt: now,
          ...(photoUrl ? { returnPhotoUrl: photoUrl } : {}),
        },
      });
      return NextResponse.json({ loan: updated });
    }

    return NextResponse.json(
      { error: "Aksi transaksi tidak dikenali." },
      { status: 400 }
    );
  } catch (error) {
    console.error("PATCH /api/loans/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status peminjaman." },
      { status: 500 }
    );
  }
}
