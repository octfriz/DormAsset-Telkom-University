import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma, withPrismaRetry } from "@/lib/prisma";
import {
  FLAT_LOAN_INCLUDE,
  fetchDemoUsers,
  serializeAsset,
  serializeLoan,
  serializeUser,
} from "@/lib/queries";
import { MyAssetsClient } from "@/components/MyAssetsClient";

export const metadata: Metadata = {
  title: "Aset Saya & Permintaan",
};

export const dynamic = "force-dynamic";

export default async function MyAssetsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const userId = await getSessionUserId();
  if (!userId) {
    redirect("/login");
  }

  const [sp, demoUsers, assets, ownerLoans] = await Promise.all([
    searchParams,
    fetchDemoUsers(),
    withPrismaRetry(() =>
      prisma.asset.findMany({
        where: { ownerId: userId },
        orderBy: [{ createdAt: "desc" }],
      })
    ),
    withPrismaRetry(() =>
      prisma.loan.findMany({
        where: { ownerId: userId },
        orderBy: [{ createdAt: "desc" }],
        include: FLAT_LOAN_INCLUDE,
      })
    ),
  ]);

  const usersById = new Map(demoUsers.map((u) => [u.id, u]));
  const user = usersById.get(userId);
  if (!user) {
    redirect("/login");
  }

  return (
    <MyAssetsClient
      user={serializeUser(user)}
      demoUsers={demoUsers.map(serializeUser)}
      initialAssets={assets.map((asset) => serializeAsset(asset, usersById))}
      ownerLoans={ownerLoans.map((loan) => serializeLoan(loan, usersById))}
      initialTab={sp.tab}
    />
  );
}
