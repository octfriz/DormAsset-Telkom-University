import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { RESOLUTION_STATUSES } from "@/lib/constants";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
    }

    if (user.role !== "SENIOR_RESIDENT" && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Hanya Senior Resident atau Admin yang dapat memproses eskalasi." },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await req.json();
    const { resolutionStatus, restoreAsset } = body as {
      resolutionStatus?: string;
      restoreAsset?: boolean;
    };

    if (
      !resolutionStatus ||
      !RESOLUTION_STATUSES.includes(
        resolutionStatus as (typeof RESOLUTION_STATUSES)[number]
      )
    ) {
      return NextResponse.json(
        { error: "Status resolusi tidak valid." },
        { status: 400 }
      );
    }

    const incident = await prisma.incidentReport.findUnique({
      where: { id },
      include: { loan: true },
    });

    if (!incident) {
      return NextResponse.json(
        { error: "Laporan insiden tidak ditemukan." },
        { status: 404 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const nextIncident = await tx.incidentReport.update({
        where: { id },
        data: {
          resolutionStatus,
          assignedSrId: user.id,
        },
      });

      const targetBorrowerId = incident.loan?.borrowerId ?? incident.reporterId;

      if (resolutionStatus === "CLEARANCE_LOCKED" && targetBorrowerId) {
        await tx.user.update({
          where: { id: targetBorrowerId },
          data: { isClearanceLocked: true },
        });
      }

      if (resolutionStatus === "RESOLVED") {
        if (targetBorrowerId) {
          const remainingLocks = await tx.incidentReport.count({
            where: {
              id: { not: id },
              resolutionStatus: "CLEARANCE_LOCKED",
              OR: [
                { loan: { borrowerId: targetBorrowerId } },
                { reporterId: targetBorrowerId, loanId: null },
              ],
            },
          });
          if (remainingLocks === 0) {
            await tx.user.update({
              where: { id: targetBorrowerId },
              data: { isClearanceLocked: false },
            });
          }
        }

        if (incident.loan) {
          if (incident.loan.status === "BERMASALAH") {
            await tx.loan.update({
              where: { id: incident.loan.id },
              data: {
                status: "SELESAI",
                returnedAt: incident.loan.returnedAt ?? new Date(),
              },
            });
          }
          if (restoreAsset) {
            await tx.asset.update({
              where: { id: incident.loan.assetId },
              data: { status: "TERSEDIA" },
            });
          }
        }
      }

      return nextIncident;
    });

    return NextResponse.json({ incident: updated });
  } catch (error) {
    console.error("PATCH /api/incidents/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status insiden." },
      { status: 500 }
    );
  }
}
