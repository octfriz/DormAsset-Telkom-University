"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Box,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { AssetDTO, LoanDTO, UserSummary } from "@/types/dorm";
import {
  ASSET_CATEGORIES,
  PUTRA_BUILDINGS,
  PUTRI_BUILDINGS,
  REVIEW_TAGS,
  SR_DUTY_HOURS,
} from "@/lib/constants";
import { formatJakartaDateTime } from "@/lib/temporal";
import { AppShell } from "./AppShell";
import { AssetStatusBadge, LoanStatusBadge, TierBadge } from "./StatusBadge";
import { PhotoUploadField } from "./PhotoUploadField";
import { ModalDialog } from "./ModalDialog";
import { useAnnouncer } from "./AnnouncerProvider";

interface MyAssetsClientProps {
  user: UserSummary;
  demoUsers: UserSummary[];
  initialAssets: AssetDTO[];
  ownerLoans: LoanDTO[];
  initialTab?: string;
}

export function MyAssetsClient({
  user,
  demoUsers,
  initialAssets,
  ownerLoans,
  initialTab,
}: MyAssetsClientProps) {
  const router = useRouter();
  const { announce } = useAnnouncer();

  const [assets, setAssets] = useState<AssetDTO[]>(initialAssets);
  const [loans, setLoans] = useState<LoanDTO[]>(ownerLoans);
  useEffect(() => {
    setAssets(initialAssets);
  }, [initialAssets]);
  useEffect(() => {
    setLoans(ownerLoans);
  }, [ownerLoans]);
  const [activeTab, setActiveTab] = useState<"ASET" | "PERMINTAAN">(
    initialTab === "permintaan" ? "PERMINTAAN" : "ASET"
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [handoverDrafts, setHandoverDrafts] = useState<Record<string, string>>(
    {}
  );

  // Add asset modal state
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>("Perkakas Kamar");
  const [hasElectricElement, setHasElectricElement] = useState(false);
  const [conditionInitial, setConditionInitial] = useState("Sangat Baik");
  const [defectNotes, setDefectNotes] = useState("");
  const [maxDurationHours, setMaxDurationHours] = useState(24);
  const [dormBuilding, setDormBuilding] = useState(user.dormBuilding);
  const [photoUrl, setPhotoUrl] = useState("");
  useEffect(() => {
    setDormBuilding(user.dormBuilding);
  }, [user.dormBuilding]);
  const [submittingAsset, setSubmittingAsset] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Review borrower modal
  const [reviewLoan, setReviewLoan] = useState<LoanDTO | null>(null);
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([
    "Tepat Waktu",
    "Barang Bersih",
  ]);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const nameId = useId();
  const catId = useId();
  const condId = useId();
  const defectId = useId();
  const durId = useId();
  const buildingId = useId();
  const electricToggleId = useId();

  const effectiveRiskTier =
    category === "Elektronik" || hasElectricElement ? "ELEKTRONIK" : "UMUM";

  const actionableLoansCount = useMemo(
    () =>
      loans.filter((l) =>
        [
          "MENUNGGU_PERSETUJUAN",
          "MENUNGGU_DROP_SR",
          "LOLOS_QC_SIAP_DIAMBIL",
          "SEDANG_DIPINJAM",
          "MENUNGGU_QC_KEMBALI",
        ].includes(l.status)
      ).length,
    [loans]
  );

  const refreshData = async () => {
    const [aRes, lRes] = await Promise.all([
      fetch(`/api/assets?ownerId=${user.id}`, { cache: "no-store" }),
      fetch("/api/loans?scope=owner", { cache: "no-store" }),
    ]);
    if (aRes.ok) {
      const aJson = await aRes.json();
      setAssets(aJson.assets);
    }
    if (lRes.ok) {
      const lJson = await lRes.json();
      setLoans(lJson.loans);
    }
    router.refresh();
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (name.trim().length < 3) {
      setFormError("Nama barang minimal 3 karakter.");
      return;
    }
    if (!photoUrl) {
      setFormError("Silakan unggah foto kondisi awal barang.");
      return;
    }

    setSubmittingAsset(true);
    try {
      const res = await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          category,
          riskTier: effectiveRiskTier,
          conditionInitial,
          defectNotes: defectNotes.trim(),
          maxDurationHours,
          photoUrl,
          dormBuilding,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Gagal menambahkan barang.");
        return;
      }
      announce(`Aset ${data.asset.name} berhasil ditambahkan ke katalog.`);
      setAddOpen(false);
      setName("");
      setDefectNotes("");
      setPhotoUrl("");
      setHasElectricElement(false);
      await refreshData();
    } catch {
      setFormError("Terjadi gangguan jaringan saat menyimpan barang.");
    } finally {
      setSubmittingAsset(false);
    }
  };

  const handleToggleAssetStatus = async (asset: AssetDTO) => {
    const nextStatus = asset.status === "NONAKTIF" ? "TERSEDIA" : "NONAKTIF";
    setBusyId(asset.id);
    setActionError(null);
    try {
      const res = await fetch(`/api/assets/${asset.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Gagal mengubah status aset.");
        return;
      }
      announce(`Status ${asset.name} diubah menjadi ${nextStatus}.`);
      await refreshData();
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAsset = async (asset: AssetDTO) => {
    setBusyId(asset.id);
    setActionError(null);
    try {
      const res = await fetch(`/api/assets/${asset.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Gagal menghapus aset.");
        return;
      }
      announce(`Aset ${asset.name} dihapus.`);
      await refreshData();
    } finally {
      setBusyId(null);
    }
  };

  const handleLoanAction = async (
    loanId: string,
    action: string,
    extra: Record<string, unknown> = {},
    msg?: string
  ) => {
    setBusyId(loanId);
    setActionError(null);
    try {
      const res = await fetch(`/api/loans/${loanId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Gagal memproses aksi.");
        return;
      }
      if (msg) announce(msg);
      await refreshData();
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewLoan) return;
    setSubmittingReview(true);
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
      announce("Ulasan untuk peminjam tersimpan.");
      setReviewLoan(null);
      await refreshData();
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <AppShell
      user={user}
      demoUsers={demoUsers}
      pageTitle="Aset Saya (Mode Pemilik)"
      pageSubtitle={`${user.dormBuilding} • ${user.roomNumber}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            Kelola Aset &amp; Permintaan Pinjam
          </h1>
          <p className="text-sm text-[#475569] mt-0.5">
            Daftarkan barang kamar untuk dipinjamkan dan kelola persetujuan
            peminjam masuk.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setAddOpen(true);
          }}
          className="btn-tactile cta-primary inline-flex items-center justify-center gap-2 rounded-lg bg-[#ED1B24] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C41230] shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Barang</span>
        </button>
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

      {/* Owner Summary Strip */}
      <section
        aria-label="Ringkasan inventaris pemilik"
        className="stagger-short grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div className="dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#0F172A] shrink-0">
            <Box className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">
              Total Aset Terdaftar
            </p>
            <p className="text-xl font-bold tabular-nums text-[#0F172A]">
              {assets.length} barang
            </p>
          </div>
        </div>

        <div className="dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] flex items-center justify-center text-[#B45309] shrink-0">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">
              Perlu Aksi / Persetujuan
            </p>
            <p className="text-xl font-bold tabular-nums text-[#0F172A]">
              {
                loans.filter((l) =>
                  [
                    "MENUNGGU_PERSETUJUAN",
                    "MENUNGGU_DROP_SR",
                  ].includes(l.status) ||
                  (l.tierPath === "MANDIRI" &&
                    l.status === "SEDANG_DIPINJAM" &&
                    Boolean(l.returnPhotoUrl))
                ).length
              }{" "}
              permintaan
            </p>
          </div>
        </div>

        <div className="dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center text-[#059669] shrink-0">
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">
              Tersedia Dipinjam
            </p>
            <p className="text-xl font-bold tabular-nums text-[#0F172A]">
              {assets.filter((a) => a.status === "TERSEDIA").length} dari{" "}
              {assets.length}
            </p>
          </div>
        </div>
      </section>

      {/* Semantic Accessible Tabs */}
      <div className="border-b border-[#E2E8F0] flex gap-6 overflow-x-auto">
        <div role="tablist" aria-label="Menu pemilik aset" className="flex gap-6">
          <button
            type="button"
            role="tab"
            id="tab-aset"
            aria-selected={activeTab === "ASET"}
            onClick={() => setActiveTab("ASET")}
            className="tab-trigger py-3 text-sm text-[#475569] hover:text-[#0F172A]"
          >
            Daftar Aset Saya ({assets.length})
          </button>
          <button
            type="button"
            role="tab"
            id="tab-permintaan"
            aria-selected={activeTab === "PERMINTAAN"}
            onClick={() => setActiveTab("PERMINTAAN")}
            className="tab-trigger py-3 text-sm text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-2"
          >
            <span>Permintaan Masuk</span>
            {actionableLoansCount > 0 ? (
              <span className="inline-flex items-center justify-center rounded-full bg-[#ED1B24] px-2 py-0.5 text-[11px] font-bold text-white">
                {actionableLoansCount}
              </span>
            ) : null}
          </button>
        </div>
      </div>

      {/* Panel 1: Daftar Aset Saya */}
      {activeTab === "ASET" ? (
        <div role="tabpanel" aria-labelledby="tab-aset">
          {assets.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center space-y-2">
              <p className="text-base font-bold text-[#0F172A]">
                Anda belum mendaftarkan barang asrama
              </p>
              <p className="text-sm text-[#64748B]">
                Klik tombol &ldquo;+ Tambah Barang&rdquo; untuk mulai berbagi
                perkakas atau elektronik dengan penghuni lain.
              </p>
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="my-assets-caption"
              className="table-wrapper"
            >
              <table className="data-table">
                <caption id="my-assets-caption" className="visually-hidden">
                  Daftar barang asrama milik {user.fullName}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Barang</th>
                    <th scope="col">Kategori &amp; Jalur</th>
                    <th scope="col">Kondisi &amp; Durasi</th>
                    <th scope="col">Status</th>
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((asset) => (
                    <tr key={asset.id}>
                      <th scope="row">
                        <div className="flex items-center gap-3">
                          <img
                            src={asset.photoUrl}
                            alt={asset.name}
                            className="w-14 h-11 object-cover rounded border border-[#E2E8F0] shrink-0"
                          />
                          <div>
                            <p className="font-bold text-[#0F172A]">
                              {asset.name}
                            </p>
                            <p className="text-xs font-normal text-[#64748B]">
                              {asset.dormBuilding}
                            </p>
                          </div>
                        </div>
                      </th>
                      <td data-label="Kategori & Jalur">
                        <div className="flex flex-col items-start gap-1">
                          <span className="text-xs font-medium text-[#334155]">
                            {asset.category}
                          </span>
                          <TierBadge riskTierOrPath={asset.riskTier} />
                        </div>
                      </td>
                      <td data-label="Kondisi & Durasi">
                        <p className="text-xs font-medium text-[#0F172A]">
                          {asset.conditionInitial}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          Maks. {asset.maxDurationHours} jam
                        </p>
                      </td>
                      <td data-label="Status">
                        <AssetStatusBadge status={asset.status} />
                      </td>
                      <td data-label="Aksi">
                        <div className="flex flex-wrap items-center gap-2">
                          {asset.status === "TERSEDIA" ||
                          asset.status === "NONAKTIF" ||
                          asset.status === "PERLU_PERBAIKAN" ? (
                            <button
                              type="button"
                              disabled={busyId === asset.id}
                              onClick={() => handleToggleAssetStatus(asset)}
                              className="btn-tactile rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 min-h-[38px] text-xs font-semibold text-[#0F172A] hover:bg-white"
                            >
                              {asset.status === "TERSEDIA"
                                ? "Nonaktifkan"
                                : "Tandai Tersedia"}
                            </button>
                          ) : (
                            <span className="text-xs text-[#64748B]">
                              Sedang bertransaksi
                            </span>
                          )}
                          {asset.status !== "SEDANG_DIPINJAM" ? (
                            <button
                              type="button"
                              disabled={busyId === asset.id}
                              onClick={() => handleDeleteAsset(asset)}
                              aria-label={`Hapus ${asset.name}`}
                              className="btn-tactile inline-flex items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] min-w-[38px] min-h-[38px] p-2 text-[#DC2626] hover:bg-[#FEE2E2]"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* Panel 2: Permintaan Masuk */
        <div role="tabpanel" aria-labelledby="tab-permintaan" className="space-y-4">
          {loans.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center space-y-2">
              <p className="text-base font-bold text-[#0F172A]">
                Belum ada permintaan peminjaman masuk
              </p>
              <p className="text-sm text-[#64748B]">
                Pengajuan pinjam dari penghuni lain akan tampil di sini beserta
                profil NIM dan Trust Score peminjam.
              </p>
            </div>
          ) : (
            loans.map((loan, index) => {
              const isBusy = busyId === loan.id;
              const myReview = loan.reviews.find((r) => r.reviewerId === user.id);
              const needsOwnerAction =
                ["MENUNGGU_PERSETUJUAN", "MENUNGGU_DROP_SR"].includes(
                  loan.status
                ) ||
                (loan.tierPath === "MANDIRI" &&
                  loan.status === "SEDANG_DIPINJAM" &&
                  Boolean(loan.returnPhotoUrl));

              return (
                <article
                  key={loan.id}
                  style={
                    {
                      "--stagger-index": Math.min(index, 5),
                    } as React.CSSProperties
                  }
                  className={`stagger-card dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 space-y-3 ${
                    needsOwnerAction ? "border-l-4 border-l-[#D97706]" : ""
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <img
                        src={loan.asset.photoUrl}
                        alt={loan.asset.name}
                        className="w-16 h-12 object-cover rounded-lg border border-[#E2E8F0] shrink-0"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-bold text-[#0F172A]">
                            {loan.asset.name}
                          </h2>
                          <TierBadge riskTierOrPath={loan.tierPath} />
                          <LoanStatusBadge status={loan.status} />
                        </div>
                        <p className="text-xs text-[#475569] mt-1">
                          Diajukan: {formatJakartaDateTime(loan.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Borrower Profile Box */}
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                    <div>
                      <span className="text-[#64748B] block">Peminjam</span>
                      <strong className="text-[#0F172A]">
                        {loan.borrower.fullName}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">NIM</span>
                      <strong className="text-[#0F172A]">
                        {loan.borrower.nim}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">Lokasi Kamar</span>
                      <strong className="text-[#0F172A]">
                        {loan.borrower.dormBuilding} • {loan.borrower.roomNumber}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#64748B] block">Reputasi</span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#0F172A]">
                        <Star
                          className="w-3.5 h-3.5 text-[#D97706] fill-[#D97706]"
                          aria-hidden="true"
                        />
                        {loan.borrower.trustScore.toFixed(1)} (
                        {loan.borrower.totalCompletedLoans} selesai)
                      </span>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-4 pt-1 border-t border-[#E2E8F0]">
                      <span className="text-[#64748B]">Alasan Pinjam: </span>
                      <span className="text-[#0F172A] font-medium">
                        {loan.purpose}
                      </span>
                    </div>
                  </div>

                  {/* Pending approval actions */}
                  {loan.status === "MENUNGGU_PERSETUJUAN" ? (
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleLoanAction(
                            loan.id,
                            "REJECT",
                            {},
                            `Permintaan dari ${loan.borrower.fullName} ditolak.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2] disabled:opacity-60"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Tolak</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleLoanAction(
                            loan.id,
                            "APPROVE",
                            {},
                            loan.tierPath === "MIDMAN_SR"
                              ? "Disetujui! Segera antar barang ke Pos Piket SR."
                              : "Disetujui! Silakan unggah foto serah terima awal."
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-[#047857] disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2
                            className="w-3.5 h-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>Setujui Peminjaman</span>
                      </button>
                    </div>
                  ) : null}

                  {/* MIDMAN_SR drop reminder for owner */}
                  {loan.status === "MENUNGGU_DROP_SR" ? (
                    <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3.5 flex items-start gap-2.5 text-xs text-[#78350F]">
                      <ShieldCheck
                        className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-bold text-[#B45309]">
                          Tindakan Pemilik: Antar Barang ke Pos Piket Senior
                          Resident
                        </p>
                        <p className="mt-0.5">
                          Bawa barang beserta kelengkapannya ke Pos Lobi Asrama
                          pada jam piket <strong>{SR_DUTY_HOURS.label}</strong>{" "}
                          untuk inspeksi QC Awal sebelum diserahkan ke peminjam.
                        </p>
                      </div>
                    </div>
                  ) : null}

                  {/* MANDIRI handover photo upload by owner */}
                  {loan.tierPath === "MANDIRI" &&
                  loan.status === "SEDANG_DIPINJAM" &&
                  !loan.handoverPhotoUrl ? (
                    <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-3.5 space-y-3">
                      <p className="text-xs font-semibold text-[#1E3A8A]">
                        Menunggu Foto Serah Terima Awal (dapat diunggah oleh
                        Pemilik atau Peminjam)
                      </p>
                      <PhotoUploadField
                        label="Foto Kondisi Awal Saat Serah Terima"
                        value={handoverDrafts[loan.id] ?? ""}
                        onChange={(url) =>
                          setHandoverDrafts((prev) => ({
                            ...prev,
                            [loan.id]: url,
                          }))
                        }
                      />
                      {handoverDrafts[loan.id] ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleLoanAction(
                              loan.id,
                              "UPLOAD_HANDOVER_PHOTO",
                              { photoUrl: handoverDrafts[loan.id] },
                              "Foto awal tersimpan dan timer dimulai."
                            )
                          }
                          className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
                        >
                          Simpan Foto &amp; Aktifkan Timer
                        </button>
                      ) : null}
                    </div>
                  ) : null}

                  {/* MANDIRI confirm return */}
                  {loan.tierPath === "MANDIRI" &&
                  loan.status === "SEDANG_DIPINJAM" &&
                  loan.returnPhotoUrl ? (
                    <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-4 space-y-3">
                      <p className="text-sm font-bold text-[#065F46]">
                        Peminjam Telah Mengunggah Bukti Pengembalian
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {loan.handoverPhotoUrl ? (
                          <figure className="rounded-lg border border-[#A7F3D0] bg-white p-2">
                            <img
                              src={loan.handoverPhotoUrl}
                              alt="Foto awal serah terima"
                              className="w-full aspect-[4/3] object-cover rounded"
                            />
                            <figcaption className="text-[11px] text-[#475569] mt-1">
                              Foto Serah Terima Awal
                            </figcaption>
                          </figure>
                        ) : null}
                        <figure className="rounded-lg border border-[#A7F3D0] bg-white p-2">
                          <img
                            src={loan.returnPhotoUrl}
                            alt="Foto pengembalian dari peminjam"
                            className="w-full aspect-[4/3] object-cover rounded"
                          />
                          <figcaption className="text-[11px] text-[#475569] mt-1">
                            Foto Pengembalian Peminjam
                          </figcaption>
                        </figure>
                      </div>
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleLoanAction(
                              loan.id,
                              "CONFIRM_RETURN",
                              {},
                              "Pengembalian dikonfirmasi selesai."
                            )
                          }
                          className="inline-flex items-center gap-2 rounded-lg bg-[#059669] px-4 py-2 text-xs font-semibold text-white hover:bg-[#047857]"
                        >
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          <span>Konfirmasi Barang Kembali &amp; Selesai</span>
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {loan.status === "SELESAI" && !myReview ? (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setReviewLoan(loan);
                          setRating(5);
                          setComment("");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E293B]"
                      >
                        <Star className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Nilai Peminjam</span>
                      </button>
                    </div>
                  ) : null}
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Modal Tambah Barang */}
      <ModalDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Daftarkan Barang Asrama Baru"
        subtitle="Pilih kategori dengan benar — barang elektronik otomatis melewati Pos QC Senior Resident."
      >
        <form onSubmit={handleCreateAsset} className="space-y-4">
          {formError ? (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#DC2626]"
            >
              {formError}
            </div>
          ) : null}

          <div>
            <label
              htmlFor={nameId}
              className="block text-sm font-semibold text-[#0F172A] mb-1"
            >
              Nama Barang <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id={nameId}
              type="text"
              required
              minLength={3}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Setrika Uap Lipat Philips 450W"
              className="field-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={catId}
                className="block text-sm font-semibold text-[#0F172A] mb-1"
              >
                Kategori <span className="text-[#DC2626]">*</span>
              </label>
              <select
                id={catId}
                value={category}
                onChange={(e) => {
                  const val = e.target.value;
                  setCategory(val);
                  if (val === "Elektronik") {
                    setHasElectricElement(true);
                  } else {
                    setHasElectricElement(false);
                  }
                }}
                className="field-input"
              >
                {ASSET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor={durId}
                className="block text-sm font-semibold text-[#0F172A] mb-1"
              >
                Maks. Durasi Pinjam (Jam)
              </label>
              <input
                id={durId}
                type="number"
                min={1}
                max={168}
                required
                value={maxDurationHours}
                onChange={(e) => setMaxDurationHours(Number(e.target.value))}
                className="field-input"
              />
            </div>
          </div>

          {/* Automatic Tiered Inspection Rule Indicator */}
          <div
            className={`rounded-lg border p-3 space-y-2 ${
              effectiveRiskTier === "ELEKTRONIK"
                ? "border-[#FDE68A] bg-[#FFFBEB]"
                : "border-[#E2E8F0] bg-[#F8FAFC]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0F172A]">
                Penentuan Jalur Inspeksi Otomatis:
              </span>
              <TierBadge riskTierOrPath={effectiveRiskTier} />
            </div>

            {category !== "Elektronik" ? (
              <label
                htmlFor={electricToggleId}
                className="flex items-start gap-2 text-xs text-[#334155] cursor-pointer"
              >
                <input
                  id={electricToggleId}
                  type="checkbox"
                  checked={hasElectricElement}
                  onChange={(e) => setHasElectricElement(e.target.checked)}
                  className="mt-0.5 accent-[#ED1B24]"
                />
                <span>
                  Barang menggunakan daya listrik / elemen pemanas (mis. panci
                  listrik, teko pemanas) — wajibkan QC Pos SR.
                </span>
              </label>
            ) : (
              <p className="text-xs text-[#78350F]">
                Kategori <strong>Elektronik</strong> otomatis mewajibkan
                penitipan &amp; pengecekan 3 poin di Pos Piket Senior Resident (
                {SR_DUTY_HOURS.label}).
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={condId}
                className="block text-sm font-semibold text-[#0F172A] mb-1"
              >
                Kondisi Awal Barang <span className="text-[#DC2626]">*</span>
              </label>
              <select
                id={condId}
                value={conditionInitial}
                onChange={(e) => setConditionInitial(e.target.value)}
                className="field-input"
              >
                <option value="Sangat Baik">Sangat Baik</option>
                <option value="Baik (Ada Baret Halus)">
                  Baik (Ada Baret Halus)
                </option>
                <option value="Layak Pakai (Ada Catatan)">
                  Layak Pakai (Ada Catatan)
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor={buildingId}
                className="block text-sm font-semibold text-[#0F172A] mb-1"
              >
                Lokasi Gedung <span className="text-[#DC2626]">*</span>
              </label>
              <select
                id={buildingId}
                value={dormBuilding}
                onChange={(e) => setDormBuilding(e.target.value)}
                className="field-input"
              >
                <optgroup label="Gedung Putra (1 – 10)">
                  {PUTRA_BUILDINGS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Gedung Putri (A – F, 11 &amp; 12)">
                  {PUTRI_BUILDINGS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor={defectId}
              className="block text-sm font-semibold text-[#0F172A] mb-1"
            >
              Catatan Kondisi / Kelengkapan (Opsional)
            </label>
            <textarea
              id={defectId}
              rows={2}
              value={defectNotes}
              onChange={(e) => setDefectNotes(e.target.value)}
              placeholder="Contoh: Kabel lengkap, terdapat baret tipis di sisi kanan."
              className="field-input"
            />
          </div>

          <PhotoUploadField
            label="Foto Kondisi Awal Barang"
            value={photoUrl}
            onChange={setPhotoUrl}
            required
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#334155]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submittingAsset}
              className="inline-flex items-center gap-2 rounded-lg bg-[#ED1B24] px-4 py-2 text-sm font-semibold text-white hover:bg-[#C41230] disabled:opacity-60"
            >
              {submittingAsset ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>Simpan Barang</span>
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Review Borrower Modal */}
      <ModalDialog
        open={reviewLoan !== null}
        onClose={() => setReviewLoan(null)}
        title="Nilai Pengalaman Peminjaman"
        subtitle={
          reviewLoan
            ? `Peminjam: ${reviewLoan.borrower.fullName} — ${reviewLoan.asset.name}`
            : undefined
        }
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setRating(num)}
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

          <div className="flex flex-wrap gap-2">
            {REVIEW_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    setSelectedTags((prev) =>
                      prev.includes(tag)
                        ? prev.filter((t) => t !== tag)
                        : [...prev, tag]
                    )
                  }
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

          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Catatan tambahan tentang ketepatan waktu dan kebersihan barang..."
            className="field-input"
          />

          <div className="flex justify-end gap-2">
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
              className="inline-flex items-center gap-2 rounded-lg bg-[#ED1B24] px-4 py-2 text-sm font-semibold text-white"
            >
              {submittingReview ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>Kirim Ulasan</span>
            </button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
