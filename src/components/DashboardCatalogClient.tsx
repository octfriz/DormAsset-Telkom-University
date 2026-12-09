"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Info,
  Loader2,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  UserCheck,
} from "lucide-react";
import type { AssetDTO, LoanDTO, UserSummary } from "@/types/dorm";
import {
  ASSET_CATEGORIES,
  isPutraBuilding,
  isPutriBuilding,
  PUTRA_BUILDINGS,
  PUTRI_BUILDINGS,
  SR_DUTY_HOURS,
} from "@/lib/constants";
import { AppShell } from "./AppShell";
import { AssetStatusBadge, TierBadge } from "./StatusBadge";
import { CountdownBadge } from "./CountdownBadge";
import { ModalDialog } from "./ModalDialog";
import { useAnnouncer } from "./AnnouncerProvider";

export interface DashboardBorrowerLoan {
  id: string;
  status: string;
  tierPath: string;
  handoverPhotoUrl: string | null;
  dueTime: string;
  asset: {
    name: string;
  };
}

interface DashboardCatalogClientProps {
  user: UserSummary;
  demoUsers: UserSummary[];
  initialAssets: AssetDTO[];
  borrowerLoans: Array<LoanDTO | DashboardBorrowerLoan>;
  initialSearch?: string;
}

export function DashboardCatalogClient({
  user,
  demoUsers,
  initialAssets,
  borrowerLoans,
  initialSearch = "",
}: DashboardCatalogClientProps) {
  const router = useRouter();
  const { announce } = useAnnouncer();
  const searchInputId = useId();
  const buildingSelectId = useId();
  const purposeId = useId();
  const purposeHintId = useId();
  const durationId = useId();

  const [assets, setAssets] = useState<AssetDTO[]>(initialAssets);
  useEffect(() => {
    setAssets(initialAssets);
  }, [initialAssets]);

  const [query, setQuery] = useState(initialSearch);
  const [buildingFilter, setBuildingFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [tierFilter, setTierFilter] = useState<"ALL" | "UMUM" | "ELEKTRONIK">(
    "ALL"
  );
  const [availableOnly, setAvailableOnly] = useState(false);

  // Detail & Borrow modal state
  const [detailAsset, setDetailAsset] = useState<AssetDTO | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<AssetDTO | null>(null);
  const [purpose, setPurpose] = useState("");
  const [purposeTouched, setPurposeTouched] = useState(false);
  const [durationHours, setDurationHours] = useState(12);
  const [submitting, setSubmitting] = useState(false);
  const [borrowError, setBorrowError] = useState<string | null>(null);

  const activeLoans = useMemo(
    () =>
      borrowerLoans.filter((l) =>
        [
          "MENUNGGU_PERSETUJUAN",
          "MENUNGGU_DROP_SR",
          "LOLOS_QC_SIAP_DIAMBIL",
          "SEDANG_DIPINJAM",
          "MENUNGGU_QC_KEMBALI",
        ].includes(l.status)
      ),
    [borrowerLoans]
  );

  const soonestRunningLoan = useMemo(() => {
    const running = borrowerLoans.filter(
      (l) =>
        l.status === "SEDANG_DIPINJAM" &&
        (l.tierPath === "MIDMAN_SR" || Boolean(l.handoverPhotoUrl))
    );
    running.sort(
      (a, b) => new Date(a.dueTime).getTime() - new Date(b.dueTime).getTime()
    );
    return running[0] ?? null;
  }, [borrowerLoans]);

  const catalogTotal = useMemo(
    () => assets.filter((a) => a.status !== "NONAKTIF").length,
    [assets]
  );

  const hasActiveFilters =
    query.trim() !== "" ||
    buildingFilter !== "ALL" ||
    categoryFilter !== "ALL" ||
    tierFilter !== "ALL" ||
    availableOnly;

  const filteredAssets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assets.filter((a) => {
      if (a.status === "NONAKTIF") return false;
      if (availableOnly && a.status !== "TERSEDIA") return false;
      if (tierFilter !== "ALL" && a.riskTier !== tierFilter) return false;

      if (buildingFilter === "MY_DORM" && a.dormBuilding !== user.dormBuilding) {
        return false;
      } else if (buildingFilter === "PUTRA" && !isPutraBuilding(a.dormBuilding)) {
        return false;
      } else if (buildingFilter === "PUTRI" && !isPutriBuilding(a.dormBuilding)) {
        return false;
      } else if (
        !["ALL", "MY_DORM", "PUTRA", "PUTRI"].includes(buildingFilter) &&
        a.dormBuilding !== buildingFilter
      ) {
        return false;
      }

      if (categoryFilter !== "ALL" && a.category !== categoryFilter) {
        return false;
      }

      if (q) {
        const hit =
          a.name.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q) ||
          (a.defectNotes ?? "").toLowerCase().includes(q) ||
          a.owner.fullName.toLowerCase().includes(q) ||
          a.dormBuilding.toLowerCase().includes(q);
        if (!hit) return false;
      }

      return true;
    });
  }, [
    assets,
    availableOnly,
    buildingFilter,
    categoryFilter,
    query,
    tierFilter,
    user.dormBuilding,
  ]);

  const resetFilters = () => {
    setQuery("");
    setBuildingFilter("ALL");
    setCategoryFilter("ALL");
    setTierFilter("ALL");
    setAvailableOnly(false);
  };

  const openBorrowModal = (asset: AssetDTO) => {
    setDetailAsset(null);
    setSelectedAsset(asset);
    setPurpose("");
    setPurposeTouched(false);
    setDurationHours(Math.min(12, asset.maxDurationHours));
    setBorrowError(null);
  };

  const handleBorrowSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsset) return;
    setPurposeTouched(true);
    setBorrowError(null);

    if (purpose.trim().length < 5) {
      setBorrowError("Alasan peminjaman minimal 5 karakter.");
      document.getElementById(purposeId)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/loans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetId: selectedAsset.id,
          purpose: purpose.trim(),
          durationHours,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBorrowError(data.error || "Gagal mengajukan peminjaman.");
        announce(data.error || "Gagal mengajukan peminjaman.", "error");
        return;
      }
      announce(
        `Pengajuan pinjam ${selectedAsset.name} berhasil dikirim.`,
        "success"
      );
      setSelectedAsset(null);
      const assetsRes = await fetch("/api/assets", { cache: "no-store" });
      if (assetsRes.ok) {
        const assetsJson = await assetsRes.json();
        setAssets(assetsJson.assets);
      }
      router.push("/peminjaman-aktif");
      router.refresh();
    } catch {
      setBorrowError("Terjadi gangguan jaringan saat mengirim pengajuan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      user={user}
      demoUsers={demoUsers}
      pageTitle="Katalog Aset Asrama"
      pageSubtitle="Telkom University • Peminjaman Mandiri & Inspeksi Pos Senior Resident"
      searchQuery={query}
      onSearchChange={setQuery}
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            Katalog Peminjaman Barang Asrama
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
            Temukan peralatan kamar, alat masak, hingga elektronik terverifikasi
            di sekitar gedung asrama Anda.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#ED1B24]" aria-hidden="true" />
          <span>Jam Pos Piket SR: {SR_DUTY_HOURS.label}</span>
        </span>
      </div>

      {/* 3 Compact Summary Cards */}
      <section
        aria-label="Ringkasan status peminjam"
        className="stagger-short grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        <div className="dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-[#2563EB] shrink-0">
              <ClipboardList className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">
                Pinjaman Aktif
              </p>
              <p className="text-2xl font-bold tabular-nums text-[#0F172A] leading-tight">
                {activeLoans.length}{" "}
                <span className="text-xs font-medium text-[#64748B]">
                  transaksi
                </span>
              </p>
            </div>
          </div>
          <Link
            href="/peminjaman-aktif"
            className="btn-tactile group inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#ED1B24] hover:text-[#C41230] shrink-0"
          >
            <span>Lacak</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform motion-reduce:transform-none" aria-hidden="true" />
          </Link>
        </div>

        <div className="dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] flex items-center justify-center text-[#B45309] shrink-0">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">
              Tenggat Terdekat
            </p>
            {soonestRunningLoan ? (
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#0F172A] truncate">
                  {soonestRunningLoan.asset.name}
                </p>
                <CountdownBadge dueTimeIso={soonestRunningLoan.dueTime} />
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-[#475569]">
                Belum ada tenggat pengembalian aktif.
              </p>
            )}
          </div>
        </div>

        <div className="dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                user.isClearanceLocked
                  ? "bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]"
                  : "bg-[#ECFDF5] border-[#A7F3D0] text-[#059669]"
              }`}
            >
              {user.isClearanceLocked ? (
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">
                Reputasi &amp; Clearance
              </p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="inline-flex items-center gap-1 text-xl font-bold tabular-nums text-[#0F172A]">
                  <Star
                    className="w-4 h-4 text-[#D97706] fill-[#D97706]"
                    aria-hidden="true"
                  />
                  {user.trustScore.toFixed(1)}
                </span>
                <span className="text-xs text-[#64748B]">
                  ({user.totalCompletedLoans} selesai)
                </span>
              </div>
            </div>
          </div>
          {user.isClearanceLocked ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#DC2626] shrink-0">
              Terkunci
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-[#059669] shrink-0">
              Aman
            </span>
          )}
        </div>
      </section>

      {/* Filter Bar */}
      <section
        aria-label="Filter katalog barang"
        className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3.5"
      >
        <search>
          <form
            onSubmit={(e) => e.preventDefault()}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-7">
              <label
                htmlFor={searchInputId}
                className="block text-xs font-semibold text-[#475569] mb-1"
              >
                Pencarian Real-Time
              </label>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id={searchInputId}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari nama barang, kategori, pemilik, atau gedung..."
                  className="field-input pl-9"
                />
              </div>
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor={buildingSelectId}
                className="block text-xs font-semibold text-[#475569] mb-1"
              >
                Lokasi Gedung Asrama
              </label>
              <select
                id={buildingSelectId}
                value={buildingFilter}
                onChange={(e) => setBuildingFilter(e.target.value)}
                className="field-input"
              >
                <option value="ALL">Semua Gedung</option>
                <option value="MY_DORM">
                  Gedung Saya ({user.dormBuilding})
                </option>
                <option value="PUTRA">Semua Gedung Putra (1–10)</option>
                <option value="PUTRI">Semua Gedung Putri (A–F, 11–12)</option>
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
          </form>
        </search>

        {/* Category + Quick Tier/Availability Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
          <div
            role="group"
            aria-label="Filter kategori barang"
            className="flex sm:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0"
          >
            <button
              type="button"
              onClick={() => setCategoryFilter("ALL")}
              aria-pressed={categoryFilter === "ALL"}
              className={`btn-tactile whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold border transition-colors ${
                categoryFilter === "ALL"
                  ? "border-[#ED1B24] bg-[#ED1B24] text-white shadow-xs"
                  : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:bg-white"
              }`}
            >
              Semua Kategori
            </button>
            {ASSET_CATEGORIES.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  aria-pressed={active}
                  className={`btn-tactile whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold border transition-colors ${
                    active
                      ? "border-[#ED1B24] bg-[#ED1B24] text-white shadow-xs"
                      : "border-[#E2E8F0] bg-[#F8FAFC] text-[#334155] hover:bg-white"
                  }`}
                >
                  {cat === "Elektronik" ? "Elektronik [Wajib QC SR]" : cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              aria-pressed={tierFilter === "ELEKTRONIK"}
              onClick={() =>
                setTierFilter((p) => (p === "ELEKTRONIK" ? "ALL" : "ELEKTRONIK"))
              }
              className={`btn-tactile inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                tierFilter === "ELEKTRONIK"
                  ? "border-[#D97706] bg-[#FFFBEB] text-[#B45309]"
                  : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Wajib Pos SR</span>
            </button>

            <button
              type="button"
              aria-pressed={tierFilter === "UMUM"}
              onClick={() =>
                setTierFilter((p) => (p === "UMUM" ? "ALL" : "UMUM"))
              }
              className={`btn-tactile inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                tierFilter === "UMUM"
                  ? "border-[#0F172A] bg-[#0F172A] text-white"
                  : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Jalur Mandiri</span>
            </button>

            <button
              type="button"
              aria-pressed={availableOnly}
              onClick={() => setAvailableOnly((p) => !p)}
              className={`btn-tactile inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                availableOnly
                  ? "border-[#059669] bg-[#ECFDF5] text-[#059669]"
                  : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hanya Tersedia</span>
            </button>
          </div>
        </div>

        {/* Result counter strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9] text-xs text-[#64748B]">
          <span>
            Menampilkan{" "}
            <strong className="text-[#0F172A]">{filteredAssets.length}</strong>{" "}
            dari <strong className="text-[#0F172A]">{catalogTotal}</strong>{" "}
            aset aktif
          </span>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-semibold text-[#C41230] hover:underline"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Reset Semua Filter</span>
            </button>
          ) : null}
        </div>
      </section>

      {/* Asset Grid */}
      <section aria-label="Daftar barang tersedia">
        {filteredAssets.length === 0 ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center space-y-2.5">
            <p className="text-base font-bold text-[#0F172A]">
              Tidak ada barang yang cocok dengan filter
            </p>
            <p className="text-sm text-[#64748B]">
              Coba ubah kata kunci pencarian, jalur inspeksi, kategori, atau
              lokasi gedung.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-white"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Filter</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredAssets.map((asset, index) => {
              const isOwn = asset.ownerId === user.id;
              const isAvailable = asset.status === "TERSEDIA";
              const canBorrow =
                isAvailable && !isOwn && !user.isClearanceLocked;

              return (
                <article
                  key={asset.id}
                  style={
                    {
                      "--stagger-index": Math.min(index, 6),
                    } as React.CSSProperties
                  }
                  className="stagger-card dorm-card group rounded-xl border border-[#E2E8F0] bg-white overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setDetailAsset(asset)}
                    aria-label={`Lihat detail ${asset.name}`}
                    className="relative aspect-[4/3] bg-[#F1F5F9] border-b border-[#E2E8F0] overflow-hidden text-left block w-full"
                  >
                    <img
                      src={asset.photoUrl}
                      alt={asset.name}
                      loading={index < 3 ? "eager" : "lazy"}
                      decoding="async"
                      fetchPriority={index === 0 ? "high" : undefined}
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300 ease-out motion-reduce:transform-none"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-slate-900/40 via-slate-900/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end justify-end p-2.5"
                    >
                      <span className="inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-[#0F172A] shadow-xs translate-y-1 group-hover:translate-y-0 transition-transform duration-200 motion-reduce:transform-none">
                        <Eye className="w-3 h-3 text-[#ED1B24]" />
                        Lihat Detail
                      </span>
                    </div>
                    <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                      <AssetStatusBadge status={asset.status} />
                    </div>
                    <div className="absolute top-2.5 right-2.5">
                      <TierBadge riskTierOrPath={asset.riskTier} />
                    </div>
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-base font-bold text-[#0F172A] leading-snug">
                          {asset.name}
                        </h2>
                      </div>
                      <p className="text-xs font-medium text-[#64748B]">
                        {asset.category} • Kondisi: {asset.conditionInitial}
                      </p>

                      {asset.defectNotes ? (
                        <p className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-2 line-clamp-2">
                          {asset.defectNotes}
                        </p>
                      ) : null}

                      <div className="pt-1 space-y-1 text-xs text-[#475569]">
                        <div className="flex items-center gap-1.5">
                          <MapPin
                            className="w-3.5 h-3.5 text-[#ED1B24] shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {asset.dormBuilding} • {asset.owner.roomNumber}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span>
                            Pemilik:{" "}
                            <strong className="text-[#0F172A]">
                              {asset.owner.fullName}
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A]">
                            <Star
                              className="w-3.5 h-3.5 text-[#D97706] fill-[#D97706]"
                              aria-hidden="true"
                            />
                            {asset.owner.trustScore.toFixed(1)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[#64748B]">
                          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Maks. durasi {asset.maxDurationHours} jam</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#F1F5F9] flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailAsset(asset)}
                        aria-label={`Detail ${asset.name}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#334155] hover:bg-white hover:border-[#94A3B8] min-h-[44px]"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Detail</span>
                      </button>

                      {isOwn ? (
                        <Link
                          href="/aset-saya"
                          className="flex-1 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#334155] hover:bg-[#F1F5F9] min-h-[44px]"
                        >
                          Kelola Aset Saya
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled={!canBorrow}
                          onClick={() => openBorrowModal(asset)}
                          className="btn-tactile cta-primary flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#ED1B24] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#C41230] shadow-xs disabled:bg-[#CBD5E1] disabled:text-[#475569] disabled:shadow-none disabled:cursor-not-allowed min-h-[44px]"
                        >
                          {user.isClearanceLocked
                            ? "Clearance Terkunci"
                            : isAvailable
                            ? "Ajukan Pinjam"
                            : "Tidak Tersedia"}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Asset Detail Inspection Modal */}
      <ModalDialog
        open={detailAsset !== null}
        onClose={() => setDetailAsset(null)}
        maxWidthClass="max-w-2xl"
        title={detailAsset ? detailAsset.name : "Detail Barang"}
        subtitle={
          detailAsset
            ? `${detailAsset.category} • ${detailAsset.dormBuilding}`
            : undefined
        }
      >
        {detailAsset ? (
          <div className="space-y-4">
            <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-[#E2E8F0] bg-[#F8FAFC]">
              <img
                src={detailAsset.photoUrl}
                alt={detailAsset.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                <AssetStatusBadge status={detailAsset.status} />
                <TierBadge riskTierOrPath={detailAsset.riskTier} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1.5 text-xs">
                <p className="font-bold text-[#0F172A] text-sm">
                  Kondisi &amp; Aturan Pinjam
                </p>
                <p className="text-[#334155]">
                  <strong>Kondisi Awal:</strong> {detailAsset.conditionInitial}
                </p>
                <p className="text-[#334155]">
                  <strong>Durasi Maksimal:</strong>{" "}
                  {detailAsset.maxDurationHours} Jam
                </p>
                <p className="text-[#475569]">
                  <strong>Catatan Pemilik:</strong>{" "}
                  {detailAsset.defectNotes || "Tidak ada catatan cacat."}
                </p>
              </div>

              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1.5 text-xs">
                <p className="font-bold text-[#0F172A] text-sm">
                  Profil Pemilik Barang
                </p>
                <p className="text-[#0F172A] font-semibold">
                  {detailAsset.owner.fullName} (NIM {detailAsset.owner.nim})
                </p>
                <p className="text-[#334155]">
                  {detailAsset.dormBuilding} • {detailAsset.owner.roomNumber}
                </p>
                <div className="flex items-center gap-3 pt-0.5">
                  <span className="inline-flex items-center gap-1 font-bold text-[#0F172A]">
                    <Star
                      className="w-3.5 h-3.5 text-[#D97706] fill-[#D97706]"
                      aria-hidden="true"
                    />
                    {detailAsset.owner.trustScore.toFixed(1)}
                  </span>
                  <span className="text-[#64748B]">
                    {detailAsset.owner.totalCompletedLoans} transaksi selesai
                  </span>
                </div>
                {detailAsset.owner.whatsappNumber ? (
                  <p className="inline-flex items-center gap-1 text-[#059669] font-semibold">
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                    {detailAsset.owner.whatsappNumber}
                  </p>
                ) : null}
              </div>
            </div>

            {detailAsset.riskTier === "ELEKTRONIK" ? (
              <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs text-[#78350F] space-y-1">
                <p className="font-bold text-[#B45309]">
                  Mekanisme Inspeksi: Jalur Perantara Pos Senior Resident (6
                  Tahap)
                </p>
                <p>
                  Barang elektronik wajib dicek 3-poin (bodi, kabel/daya,
                  kelengkapan) oleh Senior Resident di Pos Piket (
                  <strong>{SR_DUTY_HOURS.label}</strong>) saat pengambilan dan
                  pengembalian.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#334155] space-y-1">
                <p className="font-bold text-[#0F172A]">
                  Mekanisme Inspeksi: Jalur Mandiri (4 Tahap)
                </p>
                <p>
                  Serah terima dilakukan langsung antara kamar peminjam dan
                  pemilik dengan wajib mengunggah foto kondisi awal dan foto
                  pengembalian.
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setDetailAsset(null)}
                className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#334155]"
              >
                Tutup
              </button>
              {detailAsset.ownerId === user.id ? (
                <Link
                  href="/aset-saya"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white"
                >
                  Kelola di Aset Saya
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={
                    detailAsset.status !== "TERSEDIA" || user.isClearanceLocked
                  }
                  onClick={() => openBorrowModal(detailAsset)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#ED1B24] px-4 py-2 text-sm font-semibold text-white hover:bg-[#C41230] disabled:bg-[#CBD5E1] disabled:text-[#475569]"
                >
                  <span>Ajukan Pinjam Barang Ini</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        ) : null}
      </ModalDialog>

      {/* Borrow Request Modal */}
      <ModalDialog
        open={selectedAsset !== null}
        onClose={() => setSelectedAsset(null)}
        title={
          selectedAsset
            ? `Ajukan Pinjam: ${selectedAsset.name}`
            : "Ajukan Pinjam Barang"
        }
        subtitle={
          selectedAsset
            ? `Pemilik: ${selectedAsset.owner.fullName} (${selectedAsset.dormBuilding} • ${selectedAsset.owner.roomNumber})`
            : undefined
        }
      >
        {selectedAsset ? (
          <form onSubmit={handleBorrowSubmit} noValidate className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <img
                src={selectedAsset.photoUrl}
                alt={selectedAsset.name}
                className="w-full sm:w-28 aspect-[4/3] object-cover rounded-md shrink-0"
              />
              <div className="space-y-1 text-xs text-[#475569]">
                <div className="flex flex-wrap gap-1.5">
                  <TierBadge riskTierOrPath={selectedAsset.riskTier} />
                </div>
                <p className="font-semibold text-[#0F172A]">
                  Kondisi Awal: {selectedAsset.conditionInitial}
                </p>
                {selectedAsset.defectNotes ? (
                  <p>Catatan Pemilik: {selectedAsset.defectNotes}</p>
                ) : null}
              </div>
            </div>

            {selectedAsset.riskTier === "ELEKTRONIK" ? (
              <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 flex items-start gap-2.5 text-xs text-[#78350F]">
                <ShieldCheck
                  className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-bold text-[#B45309]">
                    Alur Wajib Pos Piket Senior Resident (Midman QC)
                  </p>
                  <p className="mt-0.5">
                    Setelah disetujui pemilik, barang harus dititipkan di Pos
                    Piket SR (<strong>16.00 – 20.00 WIB</strong>) untuk uji
                    kelayakan 3 poin sebelum Anda ambil.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 flex items-start gap-2.5 text-xs text-[#334155]">
                <Info
                  className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-bold text-[#0F172A]">
                    Alur Jalur Mandiri (Non-Elektronik)
                  </p>
                  <p className="mt-0.5">
                    Setelah disetujui pemilik, ambil langsung di kamar pemilik
                    dan unggah foto kondisi awal untuk mengaktifkan timer pinjam.
                  </p>
                </div>
              </div>
            )}

            {borrowError ? (
              <div
                role="alert"
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#DC2626]"
              >
                {borrowError}
              </div>
            ) : null}

            <div>
              <label
                htmlFor={purposeId}
                className="block text-sm font-semibold text-[#0F172A]"
              >
                Keperluan Peminjaman <span className="text-[#DC2626]">*</span>
              </label>
              <p id={purposeHintId} className="text-xs text-[#64748B] mb-1.5">
                Jelaskan singkat kebutuhan pemakaian barang (min. 5 karakter).
              </p>
              <textarea
                id={purposeId}
                required
                rows={3}
                value={purpose}
                aria-describedby={purposeHintId}
                aria-invalid={
                  purposeTouched && purpose.trim().length < 5 ? "true" : "false"
                }
                onChange={(e) => setPurpose(e.target.value)}
                onBlur={() => setPurposeTouched(true)}
                placeholder="Contoh: Menyetrika kemeja untuk presentasi tugas besar besok pagi."
                className={`field-input ${
                  purposeTouched && purpose.trim().length < 5
                    ? "user-invalid-fallback"
                    : ""
                }`}
              />
            </div>

            <div>
              <label
                htmlFor={durationId}
                className="block text-sm font-semibold text-[#0F172A] mb-1"
              >
                Durasi Pinjam (Maks. {selectedAsset.maxDurationHours} jam)
              </label>
              <select
                id={durationId}
                value={durationHours}
                onChange={(e) => setDurationHours(Number(e.target.value))}
                className="field-input"
              >
                {[3, 6, 12, 24, 36, 48, 72]
                  .filter((h) => h <= selectedAsset.maxDurationHours)
                  .map((h) => (
                    <option key={h} value={h}>
                      {h} Jam
                    </option>
                  ))}
                {![3, 6, 12, 24, 36, 48, 72].includes(
                  selectedAsset.maxDurationHours
                ) ? (
                  <option value={selectedAsset.maxDurationHours}>
                    {selectedAsset.maxDurationHours} Jam (Maksimal)
                  </option>
                ) : null}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setSelectedAsset(null)}
                className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#334155] hover:bg-[#F8FAFC]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-[#ED1B24] px-4 py-2 text-sm font-semibold text-white hover:bg-[#C41230] disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : null}
                <span>Kirim Pengajuan Pinjam</span>
              </button>
            </div>
          </form>
        ) : null}
      </ModalDialog>
    </AppShell>
  );
}
