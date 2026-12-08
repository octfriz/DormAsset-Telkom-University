import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import {
  getAssetStatusLabel,
  getLoanStatusLabel,
  getResolutionStatusLabel,
} from "@/lib/constants";

export function AssetStatusBadge({ status }: { status: string }) {
  if (status === "TERSEDIA") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#059669]">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{getAssetStatusLabel(status)}</span>
      </span>
    );
  }
  if (status === "SEDANG_DIPINJAM") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#2563EB]">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{getAssetStatusLabel(status)}</span>
      </span>
    );
  }
  if (status === "PERLU_PERBAIKAN") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#DC2626]">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{getAssetStatusLabel(status)}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-[#F1F5F9] px-2.5 py-1 text-xs font-semibold text-[#475569]">
      <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{getAssetStatusLabel(status)}</span>
    </span>
  );
}

export function TierBadge({
  riskTierOrPath,
}: {
  riskTierOrPath: string;
}) {
  const isSr =
    riskTierOrPath === "ELEKTRONIK" || riskTierOrPath === "MIDMAN_SR";
  if (isSr) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-xs font-semibold text-[#B45309]">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Wajib Pos SR</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#334155]">
      <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Jalur Mandiri</span>
    </span>
  );
}

export function LoanStatusBadge({ status }: { status: string }) {
  if (status === "SELESAI" || status === "LOLOS_QC_SIAP_DIAMBIL") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#059669]">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{getLoanStatusLabel(status)}</span>
      </span>
    );
  }
  if (
    status === "MENUNGGU_PERSETUJUAN" ||
    status === "MENUNGGU_DROP_SR" ||
    status === "MENUNGGU_QC_KEMBALI"
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-xs font-semibold text-[#B45309]">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{getLoanStatusLabel(status)}</span>
      </span>
    );
  }
  if (status === "SEDANG_DIPINJAM") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#2563EB]">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{getLoanStatusLabel(status)}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#DC2626]">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{getLoanStatusLabel(status)}</span>
    </span>
  );
}

export function IncidentStatusBadge({ status }: { status: string }) {
  if (status === "RESOLVED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#059669]">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{getResolutionStatusLabel(status)}</span>
      </span>
    );
  }
  if (status === "IN_MEDIATION" || status === "OPEN") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-xs font-semibold text-[#B45309]">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{getResolutionStatusLabel(status)}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#DC2626]">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{getResolutionStatusLabel(status)}</span>
    </span>
  );
}
