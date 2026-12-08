import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma, withPrismaRetry } from "@/lib/prisma";
import {
  FLAT_LOAN_INCLUDE,
  fetchDemoUsers,
  serializeHelpTicket,
  serializeIncident,
  serializeLoan,
  serializeUser,
} from "@/lib/queries";
import { HelpCenterClient } from "@/components/HelpCenterClient";

export const metadata: Metadata = {
  title: "Pusat Bantuan & Mediasi",
};

export const dynamic = "force-dynamic";

export default async function PusatBantuanPage() {
  const userId = await getSessionUserId();
  if (!userId) {
    redirect("/login");
  }

  const demoUsers = await fetchDemoUsers();
  const usersById = new Map(demoUsers.map((u) => [u.id, u]));
  const user = usersById.get(userId);
  if (!user) {
    redirect("/login");
  }

  const isSr = user.role === "SENIOR_RESIDENT" || user.role === "ADMIN";

  const [userLoans, incidents, tickets] = await Promise.all([
    withPrismaRetry(() =>
      prisma.loan.findMany({
        where: { OR: [{ borrowerId: user.id }, { ownerId: user.id }] },
        orderBy: [{ createdAt: "desc" }],
        include: FLAT_LOAN_INCLUDE,
      })
    ),
    withPrismaRetry(() =>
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
          loan: {
            select: {
              id: true,
              status: true,
              tierPath: true,
              borrowerId: true,
              ownerId: true,
              asset: {
                select: {
                  id: true,
                  name: true,
                  category: true,
                  photoUrl: true,
                  status: true,
                },
              },
            },
          },
        },
      })
    ),
    withPrismaRetry(() =>
      prisma.helpTicket.findMany({
        where: isSr ? {} : { reporterId: user.id },
        orderBy: [{ createdAt: "desc" }],
      })
    ),
  ]);

  return (
    <HelpCenterClient
      user={serializeUser(user)}
      demoUsers={demoUsers.map(serializeUser)}
      userLoans={userLoans.map((loan) => serializeLoan(loan, usersById))}
      initialIncidents={incidents.map((inc) =>
        serializeIncident(inc, usersById)
      )}
      initialTickets={tickets.map((t) => serializeHelpTicket(t, usersById))}
    />
  );
}
