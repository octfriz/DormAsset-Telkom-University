import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export default function NotFoundPage() {
  return (
    <main className="min-h-dvh bg-[#F8FAFC] text-[#0F172A] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm text-center space-y-5">
        <div className="flex items-center justify-center gap-3">
          <BrandMark />
          <div className="text-left">
            <p className="text-sm font-bold text-[#0F172A] leading-tight">
              Dorm Asset
            </p>
            <p className="text-xs text-[#64748B]">Asrama Telkom University</p>
          </div>
        </div>

        <div className="w-14 h-14 mx-auto rounded-full bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-center text-[#ED1B24]">
          <Compass className="w-7 h-7" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#C41230]">
            Error 404
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            Halaman Tidak Ditemukan
          </h1>
          <p className="text-sm text-[#475569]">
            Tautan yang Anda buka tidak tersedia atau sudah dipindahkan. Silakan
            kembali ke katalog aset asrama.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <Link
            href="/dashboard"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#ED1B24] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C41230]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Ke Katalog Aset</span>
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#334155] hover:bg-[#F8FAFC]"
          >
            Portal SSO
          </Link>
        </div>
      </div>
    </main>
  );
}
