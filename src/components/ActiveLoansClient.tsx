"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquarePlus,
  Phone,
  ShieldCheck,
  Star,
} from "lucide-react";
import type { LoanDTO, UserSummary } from "@/types/dorm";
import { REVIEW_TAGS, SR_DUTY_HOURS } from "@/lib/constants";
import { formatJakartaDateTime } from "@/lib/temporal";
import { AppShell } from "./AppShell";
import { LoanStatusBadge, TierBadge } from "./StatusBadge";
import { CountdownBadge } from "./CountdownBadge";
import { LoanStepper } from "./LoanStepper";
import { PhotoUploadField } from "./PhotoUploadField";
import { ModalDialog } from "./ModalDialog";
import { useAnnouncer } from "./AnnouncerProvider";

interface ActiveLoansClientProps {
  user: UserSummary;
  demoUsers: UserSummary[];
  initialLoans: LoanDTO[];
}

export function ActiveLoansClient({
  user,
  demoUsers,
  initialLoans,
}: ActiveLoansClientProps) {
  const router = useRouter();
  const { announce } = useAnnouncer();

  const [loans, setLoans] = useState<LoanDTO[]>(initialLoans);
  useEffect(() => {
    setLoans(initialLoans);
  }, [initialLoans]);
  const [activeTab, setActiveTab] = useState<"AKTIF" | "RIWAYAT">("AKTIF");
  const [busyLoanId, setBusyLoanId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Local photo upload drafts keyed by loanId
  const [handoverDrafts, setHandoverDrafts] = useState<Record<string, string>>(
    {}
  );
  const [returnDrafts, setReturnDrafts] = useState<Record<string, string>>({});

  // Review modal state
  const [reviewLoan, setReviewLoan] = useState<LoanDTO | null>(null);
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([
    "Tepat Waktu",
    "Barang Bersih",
  ]);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Incident modal state
  const [incidentLoan, setIncidentLoan] = useState<LoanDTO | null>(null);
  const [issueType, setIssueType] = useState<"RUSAK" | "HILANG" | "TERLAMBAT">(
    "RUSAK"
  );
  const [incidentDesc, setIncidentDesc] = useState("");
  const [incidentPhoto, setIncidentPhoto] = useState("");
  const [submittingIncident, setSubmittingIncident] = useState(false);

  const commentId = useId();
  const incDescId = useId();

  const refreshLoans = async () => {
    const res = await fetch("/api/loans?scope=borrower", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setLoans(data.loans);
    }
    router.refresh();
  };

  const activeList = useMemo(
    () =>
      loans.filter(
        (l) => !["SELESAI", "DITOLAK", "DIBATALKAN_QC"].includes(l.status)
      ),
    [loans]
  );

  const historyList = useMemo(
    () =>
      loans.filter((l) =>
        ["SELESAI", "DITOLAK", "DIBATALKAN_QC"].includes(l.status)
      ),
    [loans]
  );

  const displayed = activeTab === "AKTIF" ? activeList : historyList;

  const runLoanAction = async (
    loanId: string,
    action: string,
    extra: Record<string, unknown> = {},
    successMsg?: string
  ) => {
    setBusyLoanId(loanId);
    setActionError(null);
    try {
      const res = await fetch(`/api/loans/${loanId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Gagal memproses aksi transaksi.");
        announce(data.error || "Gagal memproses aksi transaksi.");
        return;
      }
      if (successMsg) announce(successMsg);
      await refreshLoans();
    } catch {
      setActionError("Gangguan jaringan saat memproses transaksi.");
    } finally {
      setBusyLoanId(null);
    }
  };

  const handleToggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewLoan) return;
    setSubmittingReview(true);
    setActionError(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loanId: reviewLoan.id,
          rating,
          tags: selectedTags.join(", "),
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Gagal mengirim ulasan.");
        return;
      }
      announce("Ulasan berhasil disimpan dan Trust Score diperbarui.");
      setReviewLoan(null);
      await refreshLoans();
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleIncidentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incidentLoan) return;
    if (incidentDesc.trim().length < 10) {
      setActionError("Deskripsi kendala minimal 10 karakter.");
      return;
    }
    setSubmittingIncident(true);
    setActionError(null);
    try {
      const res = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loanId: incidentLoan.id,
          issueType,
          description: incidentDesc.trim(),
          evidencePhotoUrl: incidentPhoto || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Gagal mengirim laporan insiden.");
        return;
      }
      announce("Laporan kendala dikirim ke Pos Senior Resident.");
      setIncidentLoan(null);
      setIncidentDesc("");
      setIncidentPhoto("");
      await refreshLoans();
    } finally {
      setSubmittingIncident(false);
    }
  };

  return (
    <AppShell
      user={user}
      demoUsers={demoUsers}
      pageTitle="Pinjaman Aktif & Siklus Pinjam"
      pageSubtitle="Pelacakan real-time jalur Mandiri dan Pos Senior Resident"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            Pinjaman Saya
          </h1>
          <p className="text-sm text-[#475569] mt-0.5">
            Pantau status persetujuan, unggah bukti foto serah terima, dan
            tenggat pengembalian.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="btn-tactile cta-primary inline-flex items-center justify-center rounded-lg bg-[#ED1B24] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C41230] shrink-0"
        >
          Cari Barang Lain
        </Link>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 flex items-start gap-2.5 text-sm text-[#DC2626]"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      ) : null}

      {/* Accessible Tab Switcher */}
      <div className="border-b border-[#E2E8F0] flex gap-6 overflow-x-auto">
        <div role="tablist" aria-label="Kategori daftar pinjaman" className="flex gap-6">
          <button
            type="button"
            role="tab"
            id="tab-aktif"
            aria-selected={activeTab === "AKTIF"}
            onClick={() => setActiveTab("AKTIF")}
            className="tab-trigger py-3 text-sm text-[#475569] hover:text-[#0F172A]"
          >
            Sedang Berjalan ({activeList.length})
          </button>
          <button
            type="button"
            role="tab"
            id="tab-riwayat"
            aria-selected={activeTab === "RIWAYAT"}
            onClick={() => setActiveTab("RIWAYAT")}
            className="tab-trigger py-3 text-sm text-[#475569] hover:text-[#0F172A]"
          >
            Riwayat Selesai &amp; Dibatalkan ({historyList.length})
          </button>
        </div>
      </div>

      <div
        role="tabpanel"
        aria-labelledby={activeTab === "AKTIF" ? "tab-aktif" : "tab-riwayat"}
        className="space-y-4"
      >
        {displayed.length === 0 ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center space-y-2">
            <p className="text-base font-bold text-[#0F172A]">
              {activeTab === "AKTIF"
                ? "Tidak ada peminjaman berjalan saat ini"
                : "Belum ada riwayat peminjaman"}
            </p>
            <p className="text-sm text-[#64748B]">
              Ajukan peminjaman barang asrama dari Katalog untuk melihat progres
              siklusnya di sini.
            </p>
          </div>
        ) : (
          displayed.map((loan, index) => {
            const isBusy = busyLoanId === loan.id;
            const myReview = loan.reviews.find((r) => r.reviewerId === user.id);
            const initialQc = loan.qcInspections.find((q) => q.stage === "AWAL");
            const finalQc = loan.qcInspections.find((q) => q.stage === "AKHIR");
            const needsHandoverPhoto =
              loan.tierPath === "MANDIRI" &&
              loan.status === "SEDANG_DIPINJAM" &&
              !loan.handoverPhotoUrl;
            const needsReturnPhoto =
              loan.tierPath === "MANDIRI" &&
              loan.status === "SEDANG_DIPINJAM" &&
              Boolean(loan.handoverPhotoUrl) &&
              !loan.returnPhotoUrl;
            const needsBorrowerAction =
              needsHandoverPhoto ||
              needsReturnPhoto ||
              loan.status === "LOLOS_QC_SIAP_DIAMBIL";
            const countdownRunning =
              loan.status === "SEDANG_DIPINJAM" &&
              (loan.tierPath === "MIDMAN_SR" || Boolean(loan.handoverPhotoUrl));

            return (
              <article
                key={loan.id}
                style={
                  {
                    "--stagger-index": Math.min(index, 5),
                  } as React.CSSProperties
                }
                className={`stagger-card dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 space-y-4 ${
                  needsBorrowerAction ? "border-l-4 border-l-[#ED1B24]" : ""
                }`}
              >
                {/* Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex items-start gap-3.5">
                    <img
                      src={loan.asset.photoUrl}
                      alt={loan.asset.name}
                      className="w-20 h-16 object-cover rounded-lg border border-[#E2E8F0] shrink-0"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-[#0F172A]">
                          {loan.asset.name}
                        </h2>
                        <TierBadge riskTierOrPath={loan.tierPath} />
                        <LoanStatusBadge status={loan.status} />
                      </div>
                      <p className="text-xs text-[#475569]">
                        Pemilik: <strong>{loan.owner.fullName}</strong> (
                        {loan.owner.dormBuilding} • {loan.owner.roomNumber})
                        {" • "}
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" aria-hidden="true" />
                          {loan.owner.whatsappNumber}
                        </span>
                      </p>
                      <p className="text-xs text-[#64748B]">
                        Keperluan: {loan.purpose}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {countdownRunning ? (
                      <CountdownBadge dueTimeIso={loan.dueTime} />
                    ) : loan.status === "SEDANG_DIPINJAM" &&
                      !loan.handoverPhotoUrl ? (
                      <CountdownBadge
                        dueTimeIso={loan.dueTime}
                        pausedLabel="Menunggu foto awal untuk mulai timer"
                      />
                    ) : loan.returnedAt ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#475569]">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        Dikembalikan: {formatJakartaDateTime(loan.returnedAt)}
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Stepper */}
                <LoanStepper
                  tierPath={loan.tierPath}
                  status={loan.status}
                  handoverPhotoUrl={loan.handoverPhotoUrl}
                  returnPhotoUrl={loan.returnPhotoUrl}
                />

                {/* Contextual stage guidance & interactive controls */}
                {loan.status === "MENUNGGU_PERSETUJUAN" ? (
                  <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#78350F]">
                    Menunggu konfirmasi pemilik ({loan.owner.fullName}). Anda
                    dapat menghubungi pemilik melalui WhatsApp{" "}
                    <strong>{loan.owner.whatsappNumber}</strong>.
                  </div>
                ) : null}

                {loan.status === "MENUNGGU_DROP_SR" ? (
                  <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3.5 flex items-start gap-2.5 text-xs text-[#78350F]">
                    <ShieldCheck
                      className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-bold text-[#B45309]">
                        Menunggu Pemilik Menitipkan Barang di Pos Piket SR
                      </p>
                      <p className="mt-0.5">
                        Jam layanan Pos Piket Senior Resident:{" "}
                        <strong>{SR_DUTY_HOURS.label}</strong>. Setelah lolos
                        Quality Check 3 poin, status akan berubah menjadi siap
                        diambil.
                      </p>
                    </div>
                  </div>
                ) : null}

                {loan.status === "DIBATALKAN_QC" ? (
                  <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B] space-y-1">
                    <p className="font-bold">
                      Transaksi Dibatalkan Otomatis oleh Pos SR (Gagal QC Awal)
                    </p>
                    <p>
                      Senior Resident menemukan kondisi barang tidak lolos uji
                      kelayakan awal sehingga Anda terlindungi dari risiko
                      kerusakan bawaan.
                      {initialQc?.notes ? ` Catatan SR: "${initialQc.notes}"` : ""}
                    </p>
                  </div>
                ) : null}

                {loan.status === "LOLOS_QC_SIAP_DIAMBIL" ? (
                  <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 text-xs text-[#065F46]">
                      <p className="font-bold text-sm">
                        Barang Lolos QC Awal — Siap Diambil di Pos Piket SR!
                      </p>
                      <p>
                        Diperiksa oleh{" "}
                        <strong>
                          {initialQc?.srInspector?.fullName ?? "Senior Resident"}
                        </strong>{" "}
                        ({SR_DUTY_HOURS.label}).{" "}
                        {initialQc?.notes ? `Catatan: ${initialQc.notes}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runLoanAction(
                          loan.id,
                          "CONFIRM_PICKUP",
                          {},
                          "Barang berhasil diambil dan timer peminjaman dimulai."
                        )
                      }
                      className="btn-tactile inline-flex items-center justify-center gap-2 rounded-lg bg-[#059669] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#047857] disabled:opacity-60 shrink-0"
                    >
                      {isBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>Konfirmasi Barang Diambil</span>
                    </button>
                  </div>
                ) : null}

                {/* MANDIRI: Step 2 Upload Handover Photo */}
                {needsHandoverPhoto ? (
                  <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-4 space-y-3">
                    <div>
                      <p className="text-sm font-bold text-[#1E3A8A]">
                        Unggah Foto Kondisi Fisik Awal (Jalur Mandiri)
                      </p>
                      <p className="text-xs text-[#1E40AF] mt-0.5">
                        Ambil barang langsung ke {loan.owner.roomNumber} lalu
                        unggah foto serah terima untuk mengaktifkan hitung mundur
                        durasi pinjam.
                      </p>
                    </div>
                    <PhotoUploadField
                      label="Foto Serah Terima Awal"
                      value={handoverDrafts[loan.id] ?? ""}
                      onChange={(url) =>
                        setHandoverDrafts((prev) => ({ ...prev, [loan.id]: url }))
                      }
                      required
                    />
                    {handoverDrafts[loan.id] ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runLoanAction(
                            loan.id,
                            "UPLOAD_HANDOVER_PHOTO",
                            { photoUrl: handoverDrafts[loan.id] },
                            "Foto serah terima awal tersimpan, timer peminjaman aktif."
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : null}
                        <span>Simpan Foto &amp; Mulai Timer Pinjam</span>
                      </button>
                    ) : null}
                  </div>
                ) : null}

                {/* MANDIRI: Step 3 Upload Return Photo */}
                {loan.tierPath === "MANDIRI" &&
                loan.status === "SEDANG_DIPINJAM" &&
                loan.handoverPhotoUrl &&
                !loan.returnPhotoUrl ? (
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
                    <div>
                      <p className="text-sm font-bold text-[#0F172A]">
                        Kembalikan Barang &amp; Unggah Foto Pengembalian
                      </p>
                      <p className="text-xs text-[#475569] mt-0.5">
                        Serahkan kembali barang ke kamar pemilik lalu unggah
                        foto kondisi akhir agar pemilik dapat mengonfirmasi
                        selesai.
                      </p>
                    </div>
                    <PhotoUploadField
                      label="Foto Bukti Pengembalian"
                      value={returnDrafts[loan.id] ?? ""}
                      onChange={(url) =>
                        setReturnDrafts((prev) => ({ ...prev, [loan.id]: url }))
                      }
                      required
                    />
                    {returnDrafts[loan.id] ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runLoanAction(
                            loan.id,
                            "UPLOAD_RETURN_PHOTO",
                            { photoUrl: returnDrafts[loan.id] },
                            "Foto pengembalian dikirim ke pemilik untuk konfirmasi."
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-lg bg-[#ED1B24] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#C41230] disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : null}
                        <span>Kirim Bukti Pengembalian</span>
                      </button>
                    ) : null}
                  </div>
                ) : null}

                {loan.tierPath === "MANDIRI" &&
                loan.status === "SEDANG_DIPINJAM" &&
                loan.returnPhotoUrl ? (
                  <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs text-[#065F46]">
                    Foto pengembalian telah diunggah. Menunggu pemilik (
                    <strong>{loan.owner.fullName}</strong>) menekan konfirmasi
                    selesai.
                  </div>
                ) : null}

                {/* MIDMAN_SR: Step 4 Return to SR Post */}
                {loan.tierPath === "MIDMAN_SR" &&
                loan.status === "SEDANG_DIPINJAM" ? (
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">
                          Pengembalian via Pos Piket Senior Resident
                        </p>
                        <p className="text-xs text-[#475569] mt-0.5">
                          Letakkan barang elektronik di Pos Piket SR (
                          {SR_DUTY_HOURS.label}) lalu tekan tombol di bawah agar
                          masuk antrean QC Kembali.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runLoanAction(
                            loan.id,
                            "DROP_RETURN_SR",
                            { photoUrl: returnDrafts[loan.id] || undefined },
                            "Barang masuk antrean QC Kembali Pos Senior Resident."
                          )
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#ED1B24] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#C41230] disabled:opacity-60 shrink-0"
                      >
                        {isBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                        )}
                        <span>Kembalikan ke Pos SR</span>
                      </button>
                    </div>
                    <PhotoUploadField
                      label="Foto Kondisi Sebelum Drop ke Pos SR (Opsional)"
                      hint="Opsional sebagai dokumentasi pribadi peminjam."
                      value={returnDrafts[loan.id] ?? ""}
                      onChange={(url) =>
                        setReturnDrafts((prev) => ({ ...prev, [loan.id]: url }))
                      }
                    />
                  </div>
                ) : null}

                {loan.status === "MENUNGGU_QC_KEMBALI" ? (
                  <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#78350F]">
                    Barang telah diletakkan di Pos Piket SR dan sedang menunggu
                    perbandingan QC akhir oleh Senior Resident.
                  </div>
                ) : null}

                {/* Evidence Gallery if photos exist */}
                {loan.handoverPhotoUrl || loan.returnPhotoUrl || initialQc || finalQc ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                    {loan.handoverPhotoUrl ? (
                      <figure className="rounded-lg border border-[#E2E8F0] p-2 bg-[#F8FAFC]">
                        <img
                          src={loan.handoverPhotoUrl}
                          alt={`Bukti serah terima awal ${loan.asset.name}`}
                          className="w-full aspect-[4/3] object-cover rounded"
                        />
                        <figcaption className="text-[11px] font-medium text-[#475569] mt-1.5">
                          {initialQc
                            ? `Foto QC Awal SR (${initialQc.result})`
                            : "Foto Serah Terima Awal"}
                        </figcaption>
                      </figure>
                    ) : null}
                    {loan.returnPhotoUrl ? (
                      <figure className="rounded-lg border border-[#E2E8F0] p-2 bg-[#F8FAFC]">
                        <img
                          src={loan.returnPhotoUrl}
                          alt={`Bukti pengembalian ${loan.asset.name}`}
                          className="w-full aspect-[4/3] object-cover rounded"
                        />
                        <figcaption className="text-[11px] font-medium text-[#475569] mt-1.5">
                          {finalQc
                            ? `Foto QC Akhir SR (${finalQc.result})`
                            : "Foto Pengembalian"}
                        </figcaption>
                      </figure>
                    ) : null}
                  </div>
                ) : null}

                {/* Footer Actions: Review / Report Issue */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
                  <p className="text-xs text-[#64748B]">
                    Diajukan: {formatJakartaDateTime(loan.createdAt)}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {["SEDANG_DIPINJAM", "MENUNGGU_QC_KEMBALI"].includes(
                      loan.status
                    ) ? (
                      <button
                        type="button"
                        onClick={() => setIncidentLoan(loan)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2]"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Laporkan Kendala</span>
                      </button>
                    ) : null}

                    {loan.status === "SELESAI" && !myReview ? (
                      <button
                        type="button"
                        onClick={() => {
                          setReviewLoan(loan);
                          setRating(5);
                          setComment("");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
                      >
                        <MessageSquarePlus
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                        <span>Beri Ulasan Pemilik</span>
                      </button>
                    ) : null}

                    {myReview ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#334155]">
                        <Star
                          className="w-3.5 h-3.5 text-[#D97706] fill-[#D97706]"
                          aria-hidden="true"
                        />
                        Anda memberi rating {myReview.rating}/5
                      </span>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Review Modal */}
      <ModalDialog
        open={reviewLoan !== null}
        onClose={() => setReviewLoan(null)}
        title="Beri Ulasan & Reputasi"
        subtitle={
          reviewLoan
            ? `Untuk ${reviewLoan.owner.fullName} — ${reviewLoan.asset.name}`
            : undefined
        }
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-[#0F172A]">
              Penilaian Bintang
            </legend>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRating(num)}
                  aria-pressed={rating === num}
                  className={`inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-bold ${
                    rating === num
                      ? "border-[#D97706] bg-[#FFFBEB] text-[#B45309]"
                      : "border-[#E2E8F0] bg-white text-[#475569]"
                  }`}
                >
                  <Star
                    className={`w-4 h-4 ${
                      num <= rating
                        ? "text-[#D97706] fill-[#D97706]"
                        : "text-[#CBD5E1]"
                    }`}
                    aria-hidden="true"
                  />
                  <span>{num}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-[#0F172A]">
              Tag Apresiasi
            </legend>
            <div className="flex flex-wrap gap-2">
              {REVIEW_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleToggleTag(tag)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      active
                        ? "border-[#ED1B24] bg-[#FEF2F2] text-[#C41230]"
                        : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor={commentId}
              className="block text-sm font-semibold text-[#0F172A] mb-1"
            >
              Komentar Singkat (Opsional)
            </label>
            <textarea
              id={commentId}
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Contoh: Barang berfungsi sangat baik dan pemilik responsif."
              className="field-input"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setReviewLoan(null)}
              className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#334155]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submittingReview}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ED1B24] px-4 py-2 text-sm font-semibold text-white hover:bg-[#C41230] disabled:opacity-60"
            >
              {submittingReview ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>Kirim Ulasan</span>
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Report Incident Modal */}
      <ModalDialog
        open={incidentLoan !== null}
        onClose={() => setIncidentLoan(null)}
        title="Laporkan Kendala / Kerusakan"
        subtitle={
          incidentLoan ? `Transaksi: ${incidentLoan.asset.name}` : undefined
        }
      >
        <form onSubmit={handleIncidentSubmit} className="space-y-4">
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-[#0F172A]">
              Jenis Kendala
            </legend>
            <div className="flex flex-wrap gap-2">
              {(["RUSAK", "HILANG", "TERLAMBAT"] as const).map((t) => (
                <label
                  key={t}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                    issueType === t
                      ? "border-[#ED1B24] bg-[#FEF2F2] text-[#C41230]"
                      : "border-[#E2E8F0] bg-white text-[#334155]"
                  }`}
                >
                  <input
                    type="radio"
                    name="issueType"
                    value={t}
                    checked={issueType === t}
                    onChange={() => setIssueType(t)}
                    className="accent-[#ED1B24]"
                  />
                  <span>{t}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor={incDescId}
              className="block text-sm font-semibold text-[#0F172A] mb-1"
            >
              Kronologi Kejadian <span className="text-[#DC2626]">*</span>
            </label>
            <textarea
              id={incDescId}
              rows={3}
              required
              minLength={10}
              value={incidentDesc}
              onChange={(e) => setIncidentDesc(e.target.value)}
              placeholder="Jelaskan kondisi barang atau kendala yang terjadi (min. 10 karakter)..."
              className="field-input"
            />
          </div>

          <PhotoUploadField
            label="Foto Bukti Kendala (Opsional)"
            value={incidentPhoto}
            onChange={setIncidentPhoto}
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setIncidentLoan(null)}
              className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#334155]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submittingIncident}
              className="inline-flex items-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {submittingIncident ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>Kirim ke Pos SR</span>
            </button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
