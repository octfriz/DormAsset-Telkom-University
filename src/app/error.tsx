"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App error boundary:", error);
  }, [error]);

  return (
    <main className="min-h-dvh bg-[#F8FAFC] text-[#0F172A] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#FECACA] bg-white p-6 sm:p-8 shadow-sm text-center space-y-5">
        <div className="flex items-center justify-center gap-3">
          <BrandMark />
          <div className="text-left">
            <p className="text-sm font-bold text-[#0F172A] leading-tight">
              Dorm Asset
            </p>
            <p className="text-xs text-[#64748B]">Asrama Telkom University</p>
          </div>
        </div>

        <div className="w-14 h-14 mx-auto rounded-full bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center text-[#DC2626]">
          <AlertTriangle className="w-7 h-7" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold text-[#0F172A]">
            Terjadi Kendala Sementara
          </h1>
          <p className="text-sm text-[#475569]">
            Halaman gagal dimuat sempurna. Coba muat ulang halaman atau kembali
            ke beranda Katalog Aset.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#ED1B24] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C41230]"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Coba Muat Ulang</span>
          </button>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#334155] hover:bg-[#F8FAFC]"
          >
            Ke Katalog
          </Link>
        </div>
      </div>
    </main>
  );
}
