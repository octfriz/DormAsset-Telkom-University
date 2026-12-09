"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  XCircle,
} from "lucide-react";
import type { IncidentReportDTO, LoanDTO, UserSummary } from "@/types/dorm";
import { getIssueTypeLabel, SR_DUTY_HOURS } from "@/lib/constants";
import {
  formatJakartaDateTime,
  getTemporal,
  isWithinSrDutyHoursSync,
} from "@/lib/temporal";
import { AppShell } from "./AppShell";
import { IncidentStatusBadge, LoanStatusBadge } from "./StatusBadge";
import { PhotoUploadField } from "./PhotoUploadField";
import { ModalDialog } from "./ModalDialog";
import { useAnnouncer } from "./AnnouncerProvider";

interface PosSrClientProps {
  user: UserSummary;
  demoUsers: UserSummary[];
  initialLoans: LoanDTO[];
  initialIncidents: IncidentReportDTO[];
}

export function PosSrClient({
  user,
  demoUsers,
  initialLoans,
  initialIncidents,
}: PosSrClientProps) {
  const router = useRouter();
  const { announce } = useAnnouncer();

  const [loans, setLoans] = useState<LoanDTO[]>(initialLoans);
  const [incidents, setIncidents] =
    useState<IncidentReportDTO[]>(initialIncidents);
  useEffect(() => {
    setLoans(initialLoans);
  }, [initialLoans]);
  useEffect(() => {
    setIncidents(initialIncidents);
  }, [initialIncidents]);
  const [activeTab, setActiveTab] = useState<
    "QC_AWAL" | "QC_KEMBALI" | "INSIDEN"
  >("QC_AWAL");

  const [dutyInfo, setDutyInfo] = useState<{
    isOpen: boolean;
    currentWibTime: string;
  }>({ isOpen: true, currentWibTime: "" });

  // QC Modal state
  const [qcTarget, setQcTarget] = useState<{
    loan: LoanDTO;
    stage: "AWAL" | "AKHIR";
  } | null>(null);
  const [checkPhysicalBody, setCheckPhysicalBody] = useState(true);
  const [checkCablePower, setCheckCablePower] = useState(true);
  const [checkCompleteness, setCheckCompleteness] = useState(true);
  const [qcPhotoUrl, setQcPhotoUrl] = useState("");
  const [qcNotes, setQcNotes] = useState("");
  const [submittingQc, setSubmittingQc] = useState(false);
  const [qcError, setQcError] = useState<string | null>(null);

  // Incident resolution busy state
  const [busyIncidentId, setBusyIncidentId] = useState<string | null>(null);
  const [restoreAssetMap, setRestoreAssetMap] = useState<
    Record<string, boolean>
  >({});

  const qcNotesId = useId();

  useEffect(() => {
    let active = true;
    const checkClock = async () => {
      const TemporalApi = await getTemporal();
      if (!active) return;
      setDutyInfo(isWithinSrDutyHoursSync(TemporalApi));
    };
    void checkClock();
    const t = setInterval(() => void checkClock(), 30_000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, []);

  const initialQueue = useMemo(
    () => loans.filter((l) => l.status === "MENUNGGU_DROP_SR"),
    [loans]
  );

  const returnQueue = useMemo(
    () => loans.filter((l) => l.status === "MENUNGGU_QC_KEMBALI"),
    [loans]
  );

  const openIncidentsCount = useMemo(
    () => incidents.filter((i) => i.resolutionStatus !== "RESOLVED").length,
    [incidents]
  );

  const refreshData = async () => {
    const [lRes, iRes] = await Promise.all([
      fetch("/api/loans?scope=sr_queue", { cache: "no-store" }),
      fetch("/api/incidents", { cache: "no-store" }),
    ]);
    if (lRes.ok) {
      const lJson = await lRes.json();
      setLoans(lJson.loans);
    }
    if (iRes.ok) {
      const iJson = await iRes.json();
      setIncidents(iJson.incidents);
    }
    router.refresh();
  };

  const openQcModal = (loan: LoanDTO, stage: "AWAL" | "AKHIR") => {
    setQcTarget({ loan, stage });
    setCheckPhysicalBody(true);
    setCheckCablePower(true);
    setCheckCompleteness(true);
    setQcPhotoUrl("");
    setQcNotes("");
    setQcError(null);
  };

  const submitQcResult = async (result: "LOLOS" | "GAGAL") => {
    if (!qcTarget) return;
    setQcError(null);

    if (!qcPhotoUrl) {
      setQcError("Foto bukti Quality Check wajib diunggah sebelum menyimpan.");
      return;
    }

    if (
      result === "LOLOS" &&
      (!checkPhysicalBody || !checkCablePower || !checkCompleteness)
    ) {
      setQcError(
        "Semua 3 poin checklist harus tercentang untuk menyatakan barang LOLOS QC."
      );
      return;
    }

    setSubmittingQc(true);
    try {
      const res = await fetch("/api/qc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loanId: qcTarget.loan.id,
          stage: qcTarget.stage,
          checkPhysicalBody,
          checkCablePower,
          checkCompleteness,
          qcPhotoUrl,
          result,
          notes: qcNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQcError(data.error || "Gagal menyimpan hasil QC.");
        return;
      }

      announce(
        result === "LOLOS"
          ? `QC ${qcTarget.stage} dinyatakan LOLOS.`
          : `QC ${qcTarget.stage} dinyatakan GAGAL dan transaksi ditindaklanjuti.`
      );
      setQcTarget(null);
      await refreshData();
    } finally {
      setSubmittingQc(false);
    }
  };

  const handleIncidentResolution = async (
    incidentId: string,
    resolutionStatus: "IN_MEDIATION" | "CLEARANCE_LOCKED" | "RESOLVED"
  ) => {
    setBusyIncidentId(incidentId);
    try {
      const res = await fetch(`/api/incidents/${incidentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resolutionStatus,
          restoreAsset: restoreAssetMap[incidentId] ?? true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQcError(data.error || "Gagal memperbarui status insiden.");
        return;
      }
      announce(`Status insiden diperbarui ke ${resolutionStatus}.`);
      await refreshData();
    } finally {
      setBusyIncidentId(null);
    }
  };

  const initialQcForTarget = qcTarget?.loan.qcInspections.find(
    (q) => q.stage === "AWAL"
  );

  return (
    <AppShell
      user={user}
      demoUsers={demoUsers}
      pageTitle="Pos Piket Senior Resident"
      pageSubtitle="Quality Check Elektronik & Eskalasi Surat Bebas Asrama"
    >
      {/* Top Duty Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            Portal Midman &amp; Quality Check SR
          </h1>
          <p className="text-sm text-[#475569] mt-0.5">
            Inspeksi 3-poin barang elektronik, validasi foto awal vs kembali,
            serta kontrol Clearance Lock.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#059669]">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#059669]" />
            </span>
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Pos Piket Aktif ({SR_DUTY_HOURS.label})</span>
          </span>
          {dutyInfo.currentWibTime ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155]">
              <Clock className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
              <span>
                Waktu Asrama: {dutyInfo.currentWibTime}{" "}
                {dutyInfo.isOpen ? "(Jam Piket)" : "(Mode Siaga Demo)"}
              </span>
            </span>
          ) : null}
        </div>
      </div>

      {/* SR Queue Summary KPI Strip */}
      <section
        aria-label="Ringkasan antrean Pos Senior Resident"
        className="stagger-short grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div className="dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">
              Antrean QC Awal
            </p>
            <p className="text-2xl font-bold text-[#0F172A] mt-0.5">
              {initialQueue.length}{" "}
              <span className="text-xs font-medium text-[#64748B]">barang</span>
            </p>
          </div>
          <span className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-xs font-bold text-[#B45309]">
            Drop Pos SR
          </span>
        </div>

        <div className="dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">
              Antrean QC Kembali
            </p>
            <p className="text-2xl font-bold text-[#0F172A] mt-0.5">
              {returnQueue.length}{" "}
              <span className="text-xs font-medium text-[#64748B]">barang</span>
            </p>
          </div>
          <span className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-xs font-bold text-[#2563EB]">
            Side-by-Side
          </span>
        </div>

        <div className="dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#64748B] uppercase tracking-wide">
              Insiden &amp; Mediasi
            </p>
            <p className="text-2xl font-bold text-[#0F172A] mt-0.5">
              {openIncidentsCount}{" "}
              <span className="text-xs font-medium text-[#64748B]">aktif</span>
            </p>
          </div>
          <span
            className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
              openIncidentsCount > 0
                ? "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
                : "border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]"
            }`}
          >
            {openIncidentsCount > 0 ? "Perlu Tindak" : "Bebas Kendala"}
          </span>
        </div>
      </section>

      {/* 3 Tabs */}
      <div className="border-b border-[#E2E8F0] flex gap-6 overflow-x-auto">
        <div role="tablist" aria-label="Antrean Pos Senior Resident" className="flex gap-6">
          <button
            type="button"
            role="tab"
            id="tab-qc-awal"
            aria-selected={activeTab === "QC_AWAL"}
            onClick={() => setActiveTab("QC_AWAL")}
            className="tab-trigger py-3 text-sm text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-2"
          >
            <span>Antrean QC Awal</span>
            <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-xs font-bold text-[#0F172A]">
              {initialQueue.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-qc-kembali"
            aria-selected={activeTab === "QC_KEMBALI"}
            onClick={() => setActiveTab("QC_KEMBALI")}
            className="tab-trigger py-3 text-sm text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-2"
          >
            <span>Antrean QC Kembali</span>
            <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-xs font-bold text-[#0F172A]">
              {returnQueue.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-insiden"
            aria-selected={activeTab === "INSIDEN"}
            onClick={() => setActiveTab("INSIDEN")}
            className="tab-trigger py-3 text-sm text-[#475569] hover:text-[#0F172A] inline-flex items-center gap-2"
          >
            <span>Insiden &amp; Clearance Lock</span>
            {openIncidentsCount > 0 ? (
              <span className="rounded-full bg-[#DC2626] px-2 py-0.5 text-xs font-bold text-white">
                {openIncidentsCount}
              </span>
            ) : (
              <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-xs font-bold text-[#0F172A]">
                {incidents.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Tab 1: Antrean QC Awal */}
      {activeTab === "QC_AWAL" ? (
        <div role="tabpanel" aria-labelledby="tab-qc-awal" className="space-y-4">
          {initialQueue.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center space-y-2">
              <p className="text-base font-bold text-[#0F172A]">
                Tidak ada antrean QC Awal saat ini
              </p>
              <p className="text-sm text-[#64748B]">
                Barang elektronik yang baru disetujui pemilik akan otomatis
                muncul di sini untuk pengecekan 3-poin.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {initialQueue.map((loan, index) => (
                <article
                  key={loan.id}
                  style={
                    {
                      "--stagger-index": Math.min(index, 5),
                    } as React.CSSProperties
                  }
                  className="stagger-card dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3 flex flex-col justify-between"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={loan.asset.photoUrl}
                      alt={loan.asset.name}
                      className="w-20 h-16 object-cover rounded-lg border border-[#E2E8F0] shrink-0"
                    />
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="text-base font-bold text-[#0F172A]">
                          {loan.asset.name}
                        </h2>
                        <LoanStatusBadge status={loan.status} />
                      </div>
                      <p className="text-xs text-[#475569]">
                        Pemilik: <strong>{loan.owner.fullName}</strong> (
                        {loan.owner.dormBuilding} • {loan.owner.roomNumber})
                      </p>
                      <p className="text-xs text-[#475569]">
                        Peminjam: <strong>{loan.borrower.fullName}</strong> (
                        {loan.borrower.dormBuilding} •{" "}
                        {loan.borrower.roomNumber})
                      </p>
                      {loan.asset.defectNotes ? (
                        <p className="text-xs text-[#64748B] bg-[#F8FAFC] rounded p-1.5 border border-[#E2E8F0]">
                          Catatan pemilik: {loan.asset.defectNotes}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex justify-end pt-2 border-t border-[#F1F5F9]">
                    <button
                      type="button"
                      onClick={() => openQcModal(loan, "AWAL")}
                      className="btn-tactile cta-primary inline-flex items-center gap-2 rounded-lg bg-[#ED1B24] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#C41230]"
                    >
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      <span>Proses QC Awal</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Tab 2: Antrean QC Kembali */}
      {activeTab === "QC_KEMBALI" ? (
        <div
          role="tabpanel"
          aria-labelledby="tab-qc-kembali"
          className="space-y-4"
        >
          {returnQueue.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center space-y-2">
              <p className="text-base font-bold text-[#0F172A]">
                Tidak ada barang menunggu QC Kembali
              </p>
              <p className="text-sm text-[#64748B]">
                Barang elektronik yang dikembalikan peminjam ke Pos Piket akan
                tampil di sini dengan foto kondisi awal sebagai pembanding.
              </p>
            </div>
          ) : (
            returnQueue.map((loan, index) => {
              const initQc = loan.qcInspections.find((q) => q.stage === "AWAL");
              return (
                <article
                  key={loan.id}
                  style={
                    {
                      "--stagger-index": Math.min(index, 5),
                    } as React.CSSProperties
                  }
                  className="stagger-card dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-[#0F172A]">
                          {loan.asset.name}
                        </h2>
                        <LoanStatusBadge status={loan.status} />
                      </div>
                      <p className="text-xs text-[#475569] mt-1">
                        Peminjam: <strong>{loan.borrower.fullName}</strong> (
                        {loan.borrower.roomNumber}) • Pemilik:{" "}
                        <strong>{loan.owner.fullName}</strong> (
                        {loan.owner.roomNumber})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openQcModal(loan, "AKHIR")}
                      className="btn-tactile cta-primary inline-flex items-center justify-center gap-2 rounded-lg bg-[#ED1B24] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#C41230] shrink-0"
                    >
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      <span>Bandingkan &amp; Proses QC Kembali</span>
                    </button>
                  </div>

                  {/* Preview Side-by-Side Initial QC vs Borrower Return */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2">
                      <p className="text-xs font-bold text-[#0F172A]">
                        Kondisi QC Awal (Baseline Pos SR)
                      </p>
                      <img
                        src={initQc?.qcPhotoUrl ?? loan.asset.photoUrl}
                        alt={`QC Awal ${loan.asset.name}`}
                        className="w-full aspect-[4/3] object-cover rounded border border-[#E2E8F0] bg-white"
                      />
                      {initQc?.notes ? (
                        <p className="text-xs text-[#475569]">
                          Catatan QC Awal: {initQc.notes}
                        </p>
                      ) : null}
                    </div>
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2">
                      <p className="text-xs font-bold text-[#0F172A]">
                        Foto Pengembalian Peminjam (Jika Ada)
                      </p>
                      {loan.returnPhotoUrl ? (
                        <img
                          src={loan.returnPhotoUrl}
                          alt={`Foto pengembalian ${loan.asset.name}`}
                          className="w-full aspect-[4/3] object-cover rounded border border-[#E2E8F0] bg-white"
                        />
                      ) : (
                        <div className="w-full aspect-[4/3] rounded border border-dashed border-[#CBD5E1] bg-white flex items-center justify-center p-4 text-center text-xs text-[#64748B]">
                          Peminjam menyerahkan fisik langsung ke Pos Piket. Klik
                          &ldquo;Bandingkan &amp; Proses QC Kembali&rdquo; untuk
                          mengunggah foto QC Akhir.
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      ) : null}

      {/* Tab 3: Insiden & Clearance Lock */}
      {activeTab === "INSIDEN" ? (
        <div role="tabpanel" aria-labelledby="tab-insiden" className="space-y-4">
          {incidents.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center space-y-2">
              <p className="text-base font-bold text-[#0F172A]">
                Tidak ada laporan insiden atau eskalasi
              </p>
              <p className="text-sm text-[#64748B]">
                Semua transaksi asrama berjalan tertib dan bebas tanggungan.
              </p>
            </div>
          ) : (
            incidents.map((inc) => {
              const isBusy = busyIncidentId === inc.id;
              const targetBorrower = inc.loan?.borrower;
              return (
                <article
                  key={inc.id}
                  className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-1 text-xs font-bold text-[#DC2626]">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        {getIssueTypeLabel(inc.issueType)}
                      </span>
                      <IncidentStatusBadge status={inc.resolutionStatus} />
                      <span className="text-xs text-[#64748B]">
                        {formatJakartaDateTime(inc.createdAt)}
                      </span>
                    </div>
                    {targetBorrower?.isClearanceLocked ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#DC2626] px-2.5 py-1 text-xs font-bold text-white">
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        Bebas Asrama Terkunci
                      </span>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-8 space-y-2 text-xs sm:text-sm text-[#334155]">
                      {inc.loan ? (
                        <p className="font-bold text-[#0F172A]">
                          Barang: {inc.loan.asset.name}
                        </p>
                      ) : null}
                      <p>{inc.description}</p>
                      <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-[#64748B]">Pelapor: </span>
                          <strong className="text-[#0F172A]">
                            {inc.reporter?.fullName} ({inc.reporter?.roomNumber})
                          </strong>
                        </div>
                        {targetBorrower ? (
                          <div>
                            <span className="text-[#64748B]">
                              Peminjam Terkait:{" "}
                            </span>
                            <strong className="text-[#0F172A]">
                              {targetBorrower.fullName} (NIM {targetBorrower.nim})
                            </strong>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {inc.evidencePhotoUrl ? (
                      <div className="md:col-span-4">
                        <img
                          src={inc.evidencePhotoUrl}
                          alt="Foto bukti insiden"
                          className="w-full aspect-[4/3] object-cover rounded-lg border border-[#E2E8F0]"
                        />
                      </div>
                    ) : null}
                  </div>

                  {inc.resolutionStatus !== "RESOLVED" ? (
                    <div className="pt-3 border-t border-[#F1F5F9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-xs text-[#334155]">
                        <input
                          type="checkbox"
                          checked={restoreAssetMap[inc.id] ?? true}
                          onChange={(e) =>
                            setRestoreAssetMap((prev) => ({
                              ...prev,
                              [inc.id]: e.target.checked,
                            }))
                          }
                          className="accent-[#059669]"
                        />
                        <span>
                          Pulihkan status barang menjadi &ldquo;Tersedia&rdquo;
                          saat diselesaikan
                        </span>
                      </label>

                      <div className="flex flex-wrap items-center gap-2">
                        {inc.resolutionStatus === "OPEN" ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleIncidentResolution(inc.id, "IN_MEDIATION")
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5 text-xs font-semibold text-[#B45309] hover:bg-[#FEF3C7]"
                          >
                            <span>Mulai Mediasi</span>
                          </button>
                        ) : null}

                        {inc.resolutionStatus !== "CLEARANCE_LOCKED" ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleIncidentResolution(
                                inc.id,
                                "CLEARANCE_LOCKED"
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B91C1C]"
                          >
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Kunci Bebas Asrama</span>
                          </button>
                        ) : null}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleIncidentResolution(inc.id, "RESOLVED")
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#047857]"
                        >
                          {isBusy ? (
                            <Loader2
                              className="w-3.5 h-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>Selesaikan &amp; Buka Kunci</span>
                        </button>
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })
          )}
        </div>
      ) : null}

      {/* Modal Proses QC (Awal atau Side-by-Side Kembali) */}
      <ModalDialog
        open={qcTarget !== null}
        onClose={() => setQcTarget(null)}
        maxWidthClass="max-w-3xl"
        disableLightDismiss
        title={
          qcTarget
            ? qcTarget.stage === "AWAL"
              ? `Inspeksi QC Awal: ${qcTarget.loan.asset.name}`
              : `Inspeksi QC Kembali (Side-by-Side): ${qcTarget.loan.asset.name}`
            : "Quality Check"
        }
        subtitle={
          qcTarget
            ? `Pemilik: ${qcTarget.loan.owner.fullName} • Peminjam: ${qcTarget.loan.borrower.fullName}`
            : undefined
        }
      >
        {qcTarget ? (
          <div className="space-y-4">
            {qcError ? (
              <div
                role="alert"
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#DC2626]"
              >
                {qcError}
              </div>
            ) : null}

            <div
              className={`grid grid-cols-1 ${
                qcTarget.stage === "AKHIR" ? "md:grid-cols-2" : ""
              } gap-4`}
            >
              {/* Left panel when AKHIR: Show QC Awal comparison */}
              {qcTarget.stage === "AKHIR" ? (
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[#0F172A]">
                      Baseline QC Awal
                    </h2>
                    <span className="rounded border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#059669]">
                      Referensi Pos SR
                    </span>
                  </div>
                  <img
                    src={
                      initialQcForTarget?.qcPhotoUrl ??
                      qcTarget.loan.asset.photoUrl
                    }
                    alt="Foto QC Awal SR"
                    className="w-full aspect-[4/3] object-cover rounded-lg border border-[#E2E8F0] bg-white"
                  />
                  {initialQcForTarget ? (
                    <ul className="text-xs text-[#334155] space-y-1">
                      <li>
                        • Bodi fisik:{" "}
                        <strong>
                          {initialQcForTarget.checkPhysicalBody
                            ? "Utuh"
                            : "Bermasalah"}
                        </strong>
                      </li>
                      <li>
                        • Kabel &amp; Uji Daya:{" "}
                        <strong>
                          {initialQcForTarget.checkCablePower
                            ? "Menyala Normal"
                            : "Bermasalah"}
                        </strong>
                      </li>
                      <li>
                        • Kelengkapan:{" "}
                        <strong>
                          {initialQcForTarget.checkCompleteness
                            ? "Lengkap"
                            : "Kurang"}
                        </strong>
                      </li>
                      {initialQcForTarget.notes ? (
                        <li className="pt-1 text-[#475569]">
                          Catatan Awal: {initialQcForTarget.notes}
                        </li>
                      ) : null}
                    </ul>
                  ) : null}
                </div>
              ) : null}

              {/* Inspection Checklist & Photo Upload Form */}
              <div className="space-y-4">
                <fieldset className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 space-y-2.5">
                  <legend className="text-sm font-bold text-[#0F172A] px-1">
                    3-Poin Checklist Kelayakan Fisik
                  </legend>

                  <label className="flex items-start gap-2.5 text-xs sm:text-sm text-[#0F172A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checkPhysicalBody}
                      onChange={(e) => setCheckPhysicalBody(e.target.checked)}
                      className="mt-1 accent-[#059669]"
                    />
                    <span>
                      <strong>1. Bodi Fisik Utuh:</strong> Tidak ada retak,
                      pecah, atau penyok baru.
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs sm:text-sm text-[#0F172A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checkCablePower}
                      onChange={(e) => setCheckCablePower(e.target.checked)}
                      className="mt-1 accent-[#059669]"
                    />
                    <span>
                      <strong>2. Kabel &amp; Uji Daya Menyala:</strong> Kabel
                      tidak terkelupas dan lampu indikator/elemen menyala aman.
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs sm:text-sm text-[#0F172A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checkCompleteness}
                      onChange={(e) => setCheckCompleteness(e.target.checked)}
                      className="mt-1 accent-[#059669]"
                    />
                    <span>
                      <strong>3. Kelengkapan Aksesoris:</strong> Semua komponen
                      sesuai catatan pemilik.
                    </span>
                  </label>
                </fieldset>

                <PhotoUploadField
                  label={
                    qcTarget.stage === "AWAL"
                      ? "Unggah Foto QC Awal"
                      : "Unggah Foto QC Akhir (Saat Kembali)"
                  }
                  value={qcPhotoUrl}
                  onChange={setQcPhotoUrl}
                  required
                />

                <div>
                  <label
                    htmlFor={qcNotesId}
                    className="block text-sm font-semibold text-[#0F172A] mb-1"
                  >
                    Catatan Pemeriksaan Senior Resident
                  </label>
                  <textarea
                    id={qcNotesId}
                    rows={2}
                    value={qcNotes}
                    onChange={(e) => setQcNotes(e.target.value)}
                    placeholder={
                      qcTarget.stage === "AWAL"
                        ? "Contoh: Uji daya aman, kabel rapi, siap diambil peminjam."
                        : "Contoh: Kembali utuh atau jelaskan kerusakan yang ditemukan..."
                    }
                    className="field-input"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-[#E2E8F0]">
              <button
                type="button"
                disabled={submittingQc}
                onClick={() => submitQcResult("GAGAL")}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
              >
                {qcTarget.stage === "AWAL" ? (
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {qcTarget.stage === "AWAL"
                    ? "Gagal QC (Batalkan Pinjaman)"
                    : "Laporkan Kerusakan (Buat Insiden)"}
                </span>
              </button>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setQcTarget(null)}
                  className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#334155]"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  disabled={submittingQc}
                  onClick={() => submitQcResult("LOLOS")}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#059669] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#047857] disabled:opacity-60"
                >
                  {submittingQc ? (
                    <Loader2
                      className="w-4 h-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>
                    {qcTarget.stage === "AWAL"
                      ? "Lolos QC (Siap Diambil)"
                      : "Lolos QC Kembali (Selesai)"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </ModalDialog>
    </AppShell>
  );
}
