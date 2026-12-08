import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getSessionUserId } from "@/lib/auth";
import { prisma, withPrismaRetry } from "@/lib/prisma";
import {
  FLAT_LOAN_INCLUDE,
  fetchDemoUsers,
  serializeIncident,
  serializeLoan,
  serializeUser,
} from "@/lib/queries";
import { AppShell } from "@/components/AppShell";
import { PosSrClient } from "@/components/PosSrClient";

export const metadata: Metadata = {
  title: "Pos Piket Senior Resident",
};

export const dynamic = "force-dynamic";

export default async function PosSrPage() {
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

  if (user.role !== "SENIOR_RESIDENT" && user.role !== "ADMIN") {
    return (
      <AppShell
        user={serializeUser(user)}
        demoUsers={demoUsers.map(serializeUser)}
        pageTitle="Pos Piket Senior Resident"
        pageSubtitle="Akses Terbatas"
      >
        <div className="rounded-xl border border-[#FECACA] bg-white p-8 max-w-xl mx-auto text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-[#0F172A]">
            Portal Khusus Senior Resident &amp; Admin Asrama
          </h1>
          <p className="text-sm text-[#475569]">
            Halaman Pos Piket QC hanya dapat diakses oleh akun dengan peran{" "}
            <strong>SENIOR_RESIDENT</strong> atau <strong>ADMIN</strong>. Untuk
            menguji peran Midman QC, ganti akun aktif ke{" "}
            <strong>Reza Pratama</strong> melalui pemilih akun di bilah atas.
          </p>
          <div className="pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-lg bg-[#ED1B24] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C41230]"
            >
              Kembali ke Katalog Aset
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const [loans, incidents] = await Promise.all([
    withPrismaRetry(() =>
      prisma.loan.findMany({
        where: { tierPath: "MIDMAN_SR" },
        orderBy: [{ createdAt: "desc" }],
        include: FLAT_LOAN_INCLUDE,
      })
    ),
    withPrismaRetry(() =>
      prisma.incidentReport.findMany({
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
  ]);

  return (
    <PosSrClient
      user={serializeUser(user)}
      demoUsers={demoUsers.map(serializeUser)}
      initialLoans={loans.map((loan) => serializeLoan(loan, usersById))}
      initialIncidents={incidents.map((inc) =>
        serializeIncident(inc, usersById)
      )}
    />
  );
}
