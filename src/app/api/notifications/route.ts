import { NextResponse } from "next/server";
import { prisma, withPrismaRetry } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ACTIVE_ASSET_LOAN_STATUSES } from "@/lib/queries";

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  href: string;
  severity: "info" | "warning" | "danger" | "success";
}

export interface NavCounts {
  borrowerActive: number;
  ownerActions: number;
  srQueue: number;
  openIncidents: number;
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({
        notifications: [],
        unreadCount: 0,
        counts: {
          borrowerActive: 0,
          ownerActions: 0,
          srQueue: 0,
          openIncidents: 0,
        },
      });
    }

    const notifications: AppNotification[] = [];

    if (user.isClearanceLocked) {
      notifications.push({
        id: "clearance-lock",
        title: "Surat Bebas Asrama Terkunci",
        detail:
          "Akun Anda dibekukan sementara karena laporan insiden aktif. Hubungi Senior Resident.",
        href: "/pusat-bantuan",
        severity: "danger",
      });
    }

    const isSr = user.role === "SENIOR_RESIDENT" || user.role === "ADMIN";

    const [relevantLoans, srQueueCount, openIncidentsCount] = await Promise.all([
      withPrismaRetry(() =>
        prisma.loan.findMany({
          where: {
            OR: [{ ownerId: user.id }, { borrowerId: user.id }],
            status: { in: [...ACTIVE_ASSET_LOAN_STATUSES] },
          },
          select: {
            id: true,
            ownerId: true,
            borrowerId: true,
            tierPath: true,
            status: true,
            dueTime: true,
            returnPhotoUrl: true,
            asset: { select: { name: true } },
            borrower: { select: { fullName: true, roomNumber: true } },
          },
        })
      ),
      isSr
        ? withPrismaRetry(() =>
            prisma.loan.count({
              where: {
                status: { in: ["MENUNGGU_DROP_SR", "MENUNGGU_QC_KEMBALI"] },
              },
            })
          )
        : Promise.resolve(0),
      isSr
        ? withPrismaRetry(() =>
            prisma.incidentReport.count({
              where: { resolutionStatus: { not: "RESOLVED" } },
            })
          )
        : Promise.resolve(0),
    ]);

    let borrowerActiveCount = 0;
    let ownerActions = 0;
    const nowMs = Date.now();

    for (const loan of relevantLoans) {
      if (loan.borrowerId === user.id) {
        borrowerActiveCount += 1;

        if (loan.status === "LOLOS_QC_SIAP_DIAMBIL") {
          notifications.push({
            id: `pickup-${loan.id}`,
            title: `Lolos QC & Siap Diambil: ${loan.asset.name}`,
            detail:
              "Silakan ambil di Pos Piket Senior Resident dan konfirmasi pengambilan.",
            href: "/peminjaman-aktif",
            severity: "success",
          });
        } else if (loan.status === "SEDANG_DIPINJAM") {
          const remainingMs = loan.dueTime.getTime() - nowMs;
          if (remainingMs < 4 * 60 * 60 * 1000) {
            notifications.push({
              id: `due-${loan.id}`,
              title:
                remainingMs <= 0
                  ? `Terlambat Dikembalikan: ${loan.asset.name}`
                  : `Segera Kembalikan (< 4 Jam): ${loan.asset.name}`,
              detail:
                remainingMs <= 0
                  ? "Tenggat pengembalian telah lewat. Segera kembalikan dan unggah bukti foto."
                  : "Batas waktu peminjaman kurang dari 4 jam lagi.",
              href: "/peminjaman-aktif",
              severity: "danger",
            });
          }
        }
      }

      if (loan.ownerId === user.id) {
        if (loan.status === "MENUNGGU_PERSETUJUAN") {
          ownerActions += 1;
          notifications.push({
            id: `approve-${loan.id}`,
            title: `Permintaan Pinjam: ${loan.asset.name}`,
            detail: `${loan.borrower.fullName} (${loan.borrower.roomNumber}) menunggu persetujuan Anda.`,
            href: "/aset-saya?tab=permintaan",
            severity: "warning",
          });
        } else if (loan.status === "MENUNGGU_DROP_SR") {
          ownerActions += 1;
          notifications.push({
            id: `drop-${loan.id}`,
            title: `Antar ke Pos SR: ${loan.asset.name}`,
            detail:
              "Bawa barang elektronik ke Pos Piket SR (16.00 – 20.00 WIB) untuk QC awal.",
            href: "/aset-saya?tab=permintaan",
            severity: "warning",
          });
        } else if (
          loan.tierPath === "MANDIRI" &&
          loan.status === "SEDANG_DIPINJAM" &&
          loan.returnPhotoUrl
        ) {
          ownerActions += 1;
          notifications.push({
            id: `confirm-ret-${loan.id}`,
            title: `Konfirmasi Pengembalian: ${loan.asset.name}`,
            detail: `${loan.borrower.fullName} telah mengunggah foto pengembalian.`,
            href: "/aset-saya?tab=permintaan",
            severity: "success",
          });
        }
      }
    }

    if (srQueueCount > 0) {
      notifications.push({
        id: "sr-queue",
        title: `${srQueueCount} Antrean Inspeksi Pos SR`,
        detail:
          "Ada barang elektronik menunggu pengecekan QC awal atau QC kembali.",
        href: "/pos-sr",
        severity: "info",
      });
    }

    if (openIncidentsCount > 0) {
      notifications.push({
        id: "sr-incidents",
        title: `${openIncidentsCount} Insiden / Mediasi Aktif`,
        detail: "Tinjau laporan kendala dan status Surat Bebas Asrama.",
        href: "/pos-sr",
        severity: "danger",
      });
    }

    return NextResponse.json({
      notifications,
      unreadCount: notifications.length,
      counts: {
        borrowerActive: borrowerActiveCount,
        ownerActions,
        srQueue: srQueueCount + openIncidentsCount,
        openIncidents: openIncidentsCount,
      } satisfies NavCounts,
    });
  } catch (error) {
    console.error("GET /api/notifications error:", error);
    return NextResponse.json({
      notifications: [],
      unreadCount: 0,
      counts: {
        borrowerActive: 0,
        ownerActions: 0,
        srQueue: 0,
        openIncidents: 0,
      },
    });
  }
}
