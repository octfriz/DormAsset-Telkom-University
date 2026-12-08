import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { prisma, withPrismaRetry } from "@/lib/prisma";
import {
  FLAT_LOAN_INCLUDE,
  fetchDemoUsers,
  serializeLoan,
  serializeUser,
} from "@/lib/queries";
import { ActiveLoansClient } from "@/components/ActiveLoansClient";

export const metadata: Metadata = {
  title: "Peminjaman Aktif & Riwayat",
};

export const dynamic = "force-dynamic";

export default async function ActiveLoansPage() {
  const userId = await getSessionUserId();
  if (!userId) {
    redirect("/login");
  }

  const [demoUsers, loans] = await Promise.all([
    fetchDemoUsers(),
    withPrismaRetry(() =>
      prisma.loan.findMany({
        where: { borrowerId: userId },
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
    <ActiveLoansClient
      user={serializeUser(user)}
      demoUsers={demoUsers.map(serializeUser)}
      initialLoans={loans.map((loan) => serializeLoan(loan, usersById))}
    />
  );
}
