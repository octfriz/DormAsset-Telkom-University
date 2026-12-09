import React from "react";
import { AlertTriangle, Check, Clock } from "lucide-react";

interface LoanStepperProps {
  tierPath: string;
  status: string;
  handoverPhotoUrl?: string | null;
  returnPhotoUrl?: string | null;
}

interface StepItem {
  number: number;
  label: string;
  state: "done" | "current" | "upcoming" | "error";
}

export function LoanStepper({
  tierPath,
  status,
  handoverPhotoUrl,
  returnPhotoUrl,
}: LoanStepperProps) {
  let steps: StepItem[] = [];
  let nextHint = "";

  if (tierPath === "MANDIRI") {
    const stepLabels = [
      "Pengajuan",
      "Disetujui & Foto Awal",
      "Sedang Dipinjam",
      "Selesai",
    ];

    if (status === "DITOLAK") {
      steps = [
        { number: 1, label: stepLabels[0], state: "done" },
        { number: 2, label: "Ditolak Pemilik", state: "error" },
        { number: 3, label: stepLabels[2], state: "upcoming" },
        { number: 4, label: stepLabels[3], state: "upcoming" },
      ];
      nextHint = "Pengajuan ditolak pemilik. Anda dapat memilih barang lain di katalog.";
    } else if (status === "BERMASALAH") {
      steps = [
        { number: 1, label: stepLabels[0], state: "done" },
        { number: 2, label: stepLabels[1], state: "done" },
        { number: 3, label: "Bermasalah / Mediasi", state: "error" },
        { number: 4, label: stepLabels[3], state: "upcoming" },
      ];
      nextHint = "Transaksi ditangguhkan karena laporan insiden. Menunggu mediasi Pos SR.";
    } else if (status === "MENUNGGU_PERSETUJUAN") {
      steps = [
        { number: 1, label: stepLabels[0], state: "current" },
        { number: 2, label: stepLabels[1], state: "upcoming" },
        { number: 3, label: stepLabels[2], state: "upcoming" },
        { number: 4, label: stepLabels[3], state: "upcoming" },
      ];
      nextHint = "Menunggu persetujuan pemilik barang.";
    } else if (status === "SEDANG_DIPINJAM" && !handoverPhotoUrl) {
      steps = [
        { number: 1, label: stepLabels[0], state: "done" },
        { number: 2, label: stepLabels[1], state: "current" },
        { number: 3, label: stepLabels[2], state: "upcoming" },
        { number: 4, label: stepLabels[3], state: "upcoming" },
      ];
      nextHint = "Unggah foto serah terima awal agar timer durasi pinjam mulai berjalan.";
    } else if (status === "SEDANG_DIPINJAM" && handoverPhotoUrl) {
      steps = [
        { number: 1, label: stepLabels[0], state: "done" },
        { number: 2, label: stepLabels[1], state: "done" },
        {
          number: 3,
          label: returnPhotoUrl ? "Menunggu Konfirmasi Pemilik" : stepLabels[2],
          state: "current",
        },
        { number: 4, label: stepLabels[3], state: "upcoming" },
      ];
      nextHint = returnPhotoUrl
        ? "Foto pengembalian sudah dikirim. Pemilik perlu menekan konfirmasi selesai."
        : "Gunakan barang dengan hati-hati dan unggah foto pengembalian sebelum tenggat.";
    } else {
      steps = stepLabels.map((label, idx) => ({
        number: idx + 1,
        label,
        state: "done",
      }));
      nextHint = "Transaksi selesai! Anda dapat memberikan ulasan pengalaman.";
    }
  } else {
    const stepLabels = [
      "Pengajuan",
      "Drop ke Pos SR",
      "QC Awal SR",
      "Dipinjam",
      "QC Kembali SR",
      "Selesai",
    ];

    if (status === "DITOLAK") {
      steps = stepLabels.map((label, idx) => ({
        number: idx + 1,
        label: idx === 1 ? "Ditolak Pemilik" : label,
        state: idx === 0 ? "done" : idx === 1 ? "error" : "upcoming",
      }));
      nextHint = "Pengajuan ditolak oleh pemilik barang.";
    } else if (status === "DIBATALKAN_QC") {
      steps = stepLabels.map((label, idx) => ({
        number: idx + 1,
        label: idx === 2 ? "Gagal QC Awal" : label,
        state: idx < 2 ? "done" : idx === 2 ? "error" : "upcoming",
      }));
      nextHint = "Dibatalkan otomatis karena barang tidak lolos QC awal Senior Resident.";
    } else if (status === "BERMASALAH") {
      steps = stepLabels.map((label, idx) => ({
        number: idx + 1,
        label: idx === 4 ? "Bermasalah saat QC" : label,
        state: idx < 4 ? "done" : idx === 4 ? "error" : "upcoming",
      }));
      nextHint = "Ditemukan kendala saat QC pengembalian. Masuk antrean mediasi Pos SR.";
    } else {
      const currentIdxMap: Record<string, number> = {
        MENUNGGU_PERSETUJUAN: 0,
        MENUNGGU_DROP_SR: 1,
        LOLOS_QC_SIAP_DIAMBIL: 3,
        SEDANG_DIPINJAM: 3,
        MENUNGGU_QC_KEMBALI: 4,
        SELESAI: 6,
      };
      const hintMap: Record<string, string> = {
        MENUNGGU_PERSETUJUAN: "Menunggu persetujuan pemilik sebelum barang diantar ke Pos SR.",
        MENUNGGU_DROP_SR: "Pemilik mengantar barang ke Pos Piket SR (16.00 – 20.00 WIB) untuk QC Awal.",
        LOLOS_QC_SIAP_DIAMBIL: "Barang lolos QC 3-poin! Ambil barang di Pos SR dan tekan konfirmasi.",
        SEDANG_DIPINJAM: "Barang sedang digunakan. Kembalikan ke Pos Piket SR sebelum tenggat.",
        MENUNGGU_QC_KEMBALI: "Barang menunggu pengecekan QC Akhir (perbandingan foto) oleh Senior Resident.",
        SELESAI: "Transaksi elektronik selesai aman lewat Pos SR!",
      };
      const currentIdx = currentIdxMap[status] ?? 0;
      nextHint = hintMap[status] ?? "";
      steps = stepLabels.map((label, idx) => {
        const displayLabel =
          idx === 3 && status === "LOLOS_QC_SIAP_DIAMBIL"
            ? "Siap Diambil di Pos SR"
            : label;
        if (idx < currentIdx) return { number: idx + 1, label: displayLabel, state: "done" };
        if (idx === currentIdx) return { number: idx + 1, label: displayLabel, state: "current" };
        return { number: idx + 1, label: displayLabel, state: "upcoming" };
      });
    }
  }

  return (
    <div className="space-y-2.5">
      <ol
        aria-label="Progres siklus peminjaman"
        className={`grid grid-cols-2 sm:grid-cols-3 ${
          steps.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-6"
        } gap-2`}
      >
        {steps.map((step) => {
          const cardStyle =
            step.state === "done"
              ? "border-[#A7F3D0] bg-[#ECFDF5]/70 text-[#065F46]"
              : step.state === "current"
              ? "border-[#2563EB] bg-[#EFF6FF] text-[#1E3A8A] ring-2 ring-[#BFDBFE]/70 font-semibold"
              : step.state === "error"
              ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] font-semibold"
              : "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]";

          const circleStyle =
            step.state === "done"
              ? "bg-[#059669] text-white"
              : step.state === "current"
              ? "bg-[#2563EB] text-white"
              : step.state === "error"
              ? "bg-[#DC2626] text-white"
              : "bg-[#E2E8F0] text-[#475569]";

          return (
            <li
              key={`${step.number}-${step.label}`}
              aria-current={step.state === "current" ? "step" : undefined}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors ${cardStyle}`}
            >
              <span
                className={`relative w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${circleStyle}`}
              >
                {step.state === "current" ? (
                  <span
                    aria-hidden="true"
                    className="motion-safe:animate-ping absolute inset-0 rounded-full bg-[#2563EB] opacity-35"
                  />
                ) : null}
                {step.state === "done" ? (
                  <Check className="w-3 h-3 relative" aria-hidden="true" />
                ) : step.state === "current" ? (
                  <Clock className="w-3 h-3 relative" aria-hidden="true" />
                ) : step.state === "error" ? (
                  <AlertTriangle className="w-3 h-3 relative" aria-hidden="true" />
                ) : (
                  step.number
                )}
              </span>
              <span className="leading-tight">{step.label}</span>
            </li>
          );
        })}
      </ol>
      {nextHint ? (
        <p className="text-xs text-[#475569] pl-1">
          <strong className="text-[#0F172A]">Status Tahap:</strong> {nextHint}
        </p>
      ) : null}
    </div>
  );
}
