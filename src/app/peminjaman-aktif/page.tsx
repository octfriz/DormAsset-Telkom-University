import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ActiveLoansClient } from "@/components/ActiveLoansClient";

export const dynamic = "force-dynamic";

export default async function ActiveLoansPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const [demoUsers, loans] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ role: "asc" }, { fullName: "asc" }],
    }),
    prisma.loan.findMany({
      where: { borrowerId: user.id },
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
        incidentReports: {
          orderBy: { createdAt: "desc" },
        },
        reviews: true,
      },
    }),
  ]);

  return (
    <ActiveLoansClient
      user={{
        ...user,
        createdAt: user.createdAt.toISOString(),
      } as never}
      demoUsers={demoUsers.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
      }))}
      initialLoans={JSON.parse(JSON.stringify(loans))}
    />
  );
}
