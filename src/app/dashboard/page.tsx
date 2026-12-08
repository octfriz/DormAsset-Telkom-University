import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma, withPrismaRetry } from "@/lib/prisma";
import {
  ACTIVE_ASSET_LOAN_STATUSES,
  fetchDemoUsers,
  serializeAsset,
  serializeUser,
} from "@/lib/queries";
import { DashboardCatalogClient } from "@/components/DashboardCatalogClient";

export const metadata: Metadata = {
  title: "Katalog Aset Asrama",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const userId = await getSessionUserId();
  if (!userId) {
    redirect("/login");
  }

  const [sp, demoUsers, assets, borrowerLoans] = await Promise.all([
    searchParams,
    fetchDemoUsers(),
    withPrismaRetry(() =>
      prisma.asset.findMany({
        where: { status: { not: "NONAKTIF" } },
        orderBy: [{ createdAt: "desc" }],
        include: {
          loans: {
            where: {
              status: {
                in: [...ACTIVE_ASSET_LOAN_STATUSES],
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
      })
    ),
    withPrismaRetry(() =>
      prisma.loan.findMany({
        where: {
          borrowerId: userId,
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
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          status: true,
          tierPath: true,
          handoverPhotoUrl: true,
          dueTime: true,
          asset: { select: { name: true } },
        },
      })
    ),
  ]);

  const usersById = new Map(demoUsers.map((u) => [u.id, u]));
  const user = usersById.get(userId);
  if (!user) {
    redirect("/login");
  }

  return (
    <DashboardCatalogClient
      user={serializeUser(user)}
      demoUsers={demoUsers.map(serializeUser)}
      initialAssets={assets.map((asset) =>
        serializeAsset(asset, usersById, asset.loans)
      )}
      borrowerLoans={borrowerLoans.map((loan) => ({
        id: loan.id,
        status: loan.status,
        tierPath: loan.tierPath,
        handoverPhotoUrl: loan.handoverPhotoUrl,
        dueTime: loan.dueTime.toISOString(),
        asset: loan.asset,
      }))}
      initialSearch={sp.q ?? ""}
    />
  );
}
