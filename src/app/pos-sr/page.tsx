import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/AppShell";
import { PosSrClient } from "@/components/PosSrClient";

export const dynamic = "force-dynamic";

export default async function PosSrPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const demoUsers = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { fullName: "asc" }],
  });

  if (user.role !== "SENIOR_RESIDENT" && user.role !== "ADMIN") {
    return (
      <AppShell
        user={{
          ...user,
          createdAt: user.createdAt.toISOString(),
        } as never}
        demoUsers={demoUsers.map((u) => ({
          ...u,
          createdAt: u.createdAt.toISOString(),
        }))}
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
    prisma.loan.findMany({
      where: { tierPath: "MIDMAN_SR" },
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
    prisma.incidentReport.findMany({
      orderBy: [{ createdAt: "desc" }],
      include: {
        reporter: {
          select: {
            id: true,
            nim: true,
            fullName: true,
            dormBuilding: true,
            roomNumber: true,
            whatsappNumber: true,
          },
        },
        assignedSr: {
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
  ]);

  return (
    <PosSrClient
      user={{
        ...user,
        createdAt: user.createdAt.toISOString(),
      } as never}
      demoUsers={demoUsers.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
      }))}
      initialLoans={JSON.parse(JSON.stringify(loans))}
      initialIncidents={JSON.parse(JSON.stringify(incidents))}
    />
  );
}
