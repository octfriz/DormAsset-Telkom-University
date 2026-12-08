import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { HelpCenterClient } from "@/components/HelpCenterClient";

export const dynamic = "force-dynamic";

export default async function PusatBantuanPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const isSr = user.role === "SENIOR_RESIDENT" || user.role === "ADMIN";

  const [demoUsers, userLoans, incidents, tickets] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ role: "asc" }, { fullName: "asc" }],
    }),
    prisma.loan.findMany({
      where: { OR: [{ borrowerId: user.id }, { ownerId: user.id }] },
      orderBy: [{ createdAt: "desc" }],
      include: {
        asset: true,
        borrower: true,
        owner: true,
        qcInspections: true,
        incidentReports: true,
        reviews: true,
      },
    }),
    prisma.incidentReport.findMany({
      where: isSr
        ? {}
        : {
            OR: [
              { reporterId: user.id },
              { loan: { borrowerId: user.id } },
              { loan: { ownerId: user.id } },
            ],
          },
      orderBy: [{ createdAt: "desc" }],
      include: {
        reporter: {
          select: {
            id: true,
            nim: true,
            fullName: true,
            dormBuilding: true,
            roomNumber: true,
          },
        },
        loan: {
          include: {
            asset: true,
            borrower: true,
            owner: true,
          },
        },
      },
    }),
    prisma.helpTicket.findMany({
      where: isSr ? {} : { reporterId: user.id },
      orderBy: [{ createdAt: "desc" }],
      include: {
        reporter: {
          select: {
            id: true,
            nim: true,
            fullName: true,
            dormBuilding: true,
            roomNumber: true,
          },
        },
      },
    }),
  ]);

  return (
    <HelpCenterClient
      user={{
        ...user,
        createdAt: user.createdAt.toISOString(),
      } as never}
      demoUsers={demoUsers.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
      }))}
      userLoans={JSON.parse(JSON.stringify(userLoans))}
      initialIncidents={JSON.parse(JSON.stringify(incidents))}
      initialTickets={JSON.parse(JSON.stringify(tickets))}
    />
  );
}
