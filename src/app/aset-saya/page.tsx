import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MyAssetsClient } from "@/components/MyAssetsClient";

export const dynamic = "force-dynamic";

export default async function MyAssetsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const sp = await searchParams;

  const [demoUsers, assets, ownerLoans] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ role: "asc" }, { fullName: "asc" }],
    }),
    prisma.asset.findMany({
      where: { ownerId: user.id },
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
      },
    }),
    prisma.loan.findMany({
      where: { ownerId: user.id },
      orderBy: [{ createdAt: "desc" }],
      include: {
        asset: true,
        borrower: true,
        owner: true,
        qcInspections: {
          orderBy: { inspectedAt: "asc" },
          include: {
            srInspector: {
              select: { id: true, fullName: true, nim: true, roomNumber: true },
            },
          },
        },
        incidentReports: true,
        reviews: true,
      },
    }),
  ]);

  return (
    <MyAssetsClient
      user={{
        ...user,
        createdAt: user.createdAt.toISOString(),
      } as never}
      demoUsers={demoUsers.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
      }))}
      initialAssets={JSON.parse(JSON.stringify(assets))}
      ownerLoans={JSON.parse(JSON.stringify(ownerLoans))}
      initialTab={sp.tab}
    />
  );
}
