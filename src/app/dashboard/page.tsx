import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardCatalogClient } from "@/components/DashboardCatalogClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const sp = await searchParams;

  const [demoUsers, assets, borrowerLoans] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ role: "asc" }, { fullName: "asc" }],
    }),
    prisma.asset.findMany({
      where: { status: { not: "NONAKTIF" } },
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
    }),
    prisma.loan.findMany({
      where: { borrowerId: user.id },
      orderBy: { createdAt: "desc" },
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
    <DashboardCatalogClient
      user={{
        ...user,
        createdAt: user.createdAt.toISOString(),
      } as never}
      demoUsers={demoUsers.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
      }))}
      initialAssets={JSON.parse(JSON.stringify(assets))}
      borrowerLoans={JSON.parse(JSON.stringify(borrowerLoans))}
      initialSearch={sp.q ?? ""}
    />
  );
}
