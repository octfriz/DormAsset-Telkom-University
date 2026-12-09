"use client";

import React, { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  HelpCircle,
  Loader2,
  Phone,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import type {
  HelpTicketDTO,
  IncidentReportDTO,
  LoanDTO,
  UserSummary,
} from "@/types/dorm";
import {
  getIssueTypeLabel,
  PUTRA_BUILDINGS,
  PUTRI_BUILDINGS,
  SENIOR_RESIDENT_DIRECTORY,
  SR_DUTY_HOURS,
} from "@/lib/constants";
import { formatJakartaDateTime } from "@/lib/temporal";
import { AppShell } from "./AppShell";
import { IncidentStatusBadge } from "./StatusBadge";
import { PhotoUploadField } from "./PhotoUploadField";
import { useAnnouncer } from "./AnnouncerProvider";

interface HelpCenterClientProps {
  user: UserSummary;
  demoUsers: UserSummary[];
  userLoans: LoanDTO[];
  initialIncidents: IncidentReportDTO[];
  initialTickets: HelpTicketDTO[];
}

export function HelpCenterClient({
  user,
  demoUsers,
  userLoans,
  initialIncidents,
  initialTickets,
}: HelpCenterClientProps) {
  const router = useRouter();
  const { announce } = useAnnouncer();

  const [incidents, setIncidents] =
    useState<IncidentReportDTO[]>(initialIncidents);
  const [tickets, setTickets] = useState<HelpTicketDTO[]>(initialTickets);
  useEffect(() => {
    setIncidents(initialIncidents);
  }, [initialIncidents]);
  useEffect(() => {
    setTickets(initialTickets);
  }, [initialTickets]);

  const [mode, setMode] = useState<"INCIDENT" | "GENERAL">("INCIDENT");
  const [selectedLoanId, setSelectedLoanId] = useState(
    userLoans[0]?.id ?? ""
  );
  const [issueType, setIssueType] = useState<"RUSAK" | "HILANG" | "TERLAMBAT">(
    "RUSAK"
  );
  const [description, setDescription] = useState("");
  const [evidencePhotoUrl, setEvidencePhotoUrl] = useState("");

  // General help ticket fields
  const [dormBuilding, setDormBuilding] = useState(user.dormBuilding);
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loanSelectId = useId();
  const descId = useId();
  const buildingId = useId();
  const topicId = useId();
  const msgId = useId();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (mode === "INCIDENT") {
      if (description.trim().length < 10) {
        setErrorMsg("Kronologi kendala minimal 10 karakter.");
        return;
      }
      setSubmitting(true);
      try {
        const res = await fetch("/api/incidents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            loanId: selectedLoanId || undefined,
            issueType,
            description: description.trim(),
            evidencePhotoUrl: evidencePhotoUrl || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || "Gagal mengirim laporan insiden.");
          return;
        }
        setDescription("");
        setEvidencePhotoUrl("");
        setSuccessMsg(
          "Laporan insiden tercatat dan diteruskan ke Senior Resident."
        );
        announce("Laporan insiden berhasil dikirim ke Pos SR.");
        const incRes = await fetch("/api/incidents", { cache: "no-store" });
        if (incRes.ok) {
          const j = await incRes.json();
          setIncidents(j.incidents);
        }
        router.refresh();
      } finally {
        setSubmitting(false);
      }
    } else {
      if (topic.trim().length < 3 || message.trim().length < 10) {
        setErrorMsg(
          "Isi topik (min. 3 karakter) dan pesan kendala (min. 10 karakter)."
        );
        return;
      }
      setSubmitting(true);
      try {
        const res = await fetch("/api/help-tickets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dormBuilding,
            topic: topic.trim(),
            message: message.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || "Gagal mengirim tiket bantuan.");
          return;
        }
        setTopic("");
        setMessage("");
        setSuccessMsg("Tiket bantuan asrama berhasil dikirim.");
        announce("Tiket bantuan berhasil dikirim.");
        const tRes = await fetch("/api/help-tickets", { cache: "no-store" });
        if (tRes.ok) {
          const j = await tRes.json();
          setTickets(j.tickets);
        }
        router.refresh();
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <AppShell
      user={user}
      demoUsers={demoUsers}
      pageTitle="Pusat Bantuan & Laporan Kendala"
      pageSubtitle="Direktori Senior Resident per gedung, panduan alur pinjam, dan pelaporan insiden"
    >
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
          Pusat Bantuan &amp; Layanan Pos Piket SR
        </h1>
        <p className="text-sm text-[#475569] mt-0.5">
          Hubungi Senior Resident gedung Anda atau laporkan kendala transaksi
          secara langsung ke sistem.
        </p>
      </div>

      {/* Senior Resident Directory + Operating Hours */}
      <section aria-label="Kontak Senior Resident per Gedung" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#0F172A]">
            Kontak Senior Resident &amp; Jam Layanan Pos Piket
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1 text-xs font-bold text-[#B45309]">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Jam Operasional Pos Piket: {SR_DUTY_HOURS.label}</span>
          </span>
        </div>

        <div className="stagger-short grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {SENIOR_RESIDENT_DIRECTORY.map((sr) => (
            <div
              key={sr.building}
              className="dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#C41230]">
                <Building2 className="w-4 h-4" aria-hidden="true" />
                <span>{sr.building}</span>
              </div>
              <p className="text-sm font-bold text-[#0F172A]">{sr.name}</p>
              <p className="text-xs text-[#475569]">{sr.room}</p>
              <p className="text-xs font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
                <span>{sr.whatsapp}</span>
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Guides + Report Form Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Operational Guide */}
        <section
          aria-label="Panduan Alur Peminjaman"
          className="lg:col-span-5 space-y-4"
        >
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
            <h2 className="text-base font-bold text-[#0F172A]">
              Panduan Sistem Tiered Inspection
            </h2>

            <div className="space-y-3 text-xs sm:text-sm text-[#334155]">
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1">
                <p className="font-bold text-[#0F172A] inline-flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#334155]" aria-hidden="true" />
                  <span>1. Jalur Mandiri (Perkakas, Olahraga, Umum)</span>
                </p>
                <p className="text-xs text-[#475569]">
                  Pengajuan disetujui pemilik, serah terima antar kamar dengan
                  wajib unggah foto kondisi awal, lalu pengembalian disertai
                  foto akhir sebelum pemilik menekan konfirmasi selesai.
                </p>
              </div>

              <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 space-y-1">
                <p className="font-bold text-[#B45309] inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>2. Jalur Pos SR (Elektronik &amp; Pemanas)</span>
                </p>
                <p className="text-xs text-[#78350F]">
                  Pemilik mengantar barang ke Pos Piket SR ({SR_DUTY_HOURS.label})
                  untuk cek 3-poin (Bodi, Kabel &amp; Uji Daya, Kelengkapan).
                  Jika lolos, peminjam mengambil barang; saat kembali SR
                  membandingkan kondisi dengan foto awal.
                </p>
              </div>

              <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 space-y-1">
                <p className="font-bold text-[#DC2626] inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  <span>3. Eskalasi &amp; Kunci Surat Bebas Asrama</span>
                </p>
                <p className="text-xs text-[#991B1B]">
                  Jika barang rusak atau terlambat tanpa penyelesaian, Senior
                  Resident dapat mengaktifkan <strong>Clearance Lock</strong>{" "}
                  yang membekukan peminjaman baru dan menunda tanda tangan
                  Bebas Asrama hingga mediasi selesai.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Report Submission Form */}
        <section
          aria-label="Formulir Pelaporan Kendala"
          className="lg:col-span-7 rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4"
        >
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              Formulir Pelaporan Kendala &amp; Bantuan
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Setiap laporan tersimpan di database dan ditangani oleh Senior
              Resident gedung terkait.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setMode("INCIDENT");
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`btn-tactile rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                mode === "INCIDENT"
                  ? "border-[#ED1B24] bg-[#FEF2F2] text-[#C41230]"
                  : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:bg-white"
              }`}
            >
              Laporkan Insiden Transaksi (Rusak / Hilang / Terlambat)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("GENERAL");
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                mode === "GENERAL"
                  ? "border-[#ED1B24] bg-[#FEF2F2] text-[#C41230]"
                  : "border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]"
              }`}
            >
              Bantuan Umum / Pertanyaan Asrama
            </button>
          </div>

          {errorMsg ? (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#DC2626]"
            >
              {errorMsg}
            </div>
          ) : null}

          {successMsg ? (
            <div
              role="status"
              className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3 flex items-center gap-2 text-xs font-semibold text-[#059669]"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "INCIDENT" ? (
              <>
                <div>
                  <label
                    htmlFor={loanSelectId}
                    className="block text-sm font-semibold text-[#0F172A] mb-1"
                  >
                    Pilih Transaksi Terkait (Opsional)
                  </label>
                  <select
                    id={loanSelectId}
                    value={selectedLoanId}
                    onChange={(e) => setSelectedLoanId(e.target.value)}
                    className="field-input"
                  >
                    <option value="">
                      -- Tanpa Tautan Transaksi Spesifik --
                    </option>
                    {userLoans.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.asset.name} ({l.status})
                      </option>
                    ))}
                  </select>
                </div>

                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold text-[#0F172A]">
                    Jenis Insiden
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
                          name="helpIssueType"
                          value={t}
                          checked={issueType === t}
                          onChange={() => setIssueType(t)}
                          className="accent-[#ED1B24]"
                        />
                        <span>{getIssueTypeLabel(t)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div>
                  <label
                    htmlFor={descId}
                    className="block text-sm font-semibold text-[#0F172A] mb-1"
                  >
                    Deskripsi Kendala <span className="text-[#DC2626]">*</span>
                  </label>
                  <textarea
                    id={descId}
                    rows={3}
                    required
                    minLength={10}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Jelaskan kronologi kejadian, kondisi barang, atau kendala komunikasi..."
                    className="field-input"
                  />
                </div>

                <PhotoUploadField
                  label="Foto Bukti Pendukung (Opsional)"
                  value={evidencePhotoUrl}
                  onChange={setEvidencePhotoUrl}
                />
              </>
            ) : (
              <>
                <div>
                  <label
                    htmlFor={buildingId}
                    className="block text-sm font-semibold text-[#0F172A] mb-1"
                  >
                    Gedung Asrama Tujuan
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

                <div>
                  <label
                    htmlFor={topicId}
                    className="block text-sm font-semibold text-[#0F172A] mb-1"
                  >
                    Topik Bantuan <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id={topicId}
                    type="text"
                    required
                    minLength={3}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Contoh: Jadwal pengantaran barang di luar jam piket"
                    className="field-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor={msgId}
                    className="block text-sm font-semibold text-[#0F172A] mb-1"
                  >
                    Pesan Lengkap <span className="text-[#DC2626]">*</span>
                  </label>
                  <textarea
                    id={msgId}
                    rows={3}
                    required
                    minLength={10}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tuliskan pertanyaan atau kendala Anda untuk Senior Resident..."
                    className="field-input"
                  />
                </div>
              </>
            )}

            <div className="flex justify-end pt-2 border-t border-[#E2E8F0]">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-[#ED1B24] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C41230] disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <HelpCircle className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Kirim Laporan</span>
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* History of submitted incidents & help tickets */}
      <section aria-label="Riwayat Laporan dan Tiket" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
          <h2 className="text-base font-bold text-[#0F172A]">
            Riwayat Laporan Insiden ({incidents.length})
          </h2>
          {incidents.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              Belum ada laporan insiden yang terkait dengan akun Anda.
            </p>
          ) : (
            <ul className="divide-y divide-[#F1F5F9]">
              {incidents.map((inc) => (
                <li key={inc.id} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#DC2626]">
                      {getIssueTypeLabel(inc.issueType)}
                      {inc.loan ? ` — ${inc.loan.asset.name}` : ""}
                    </span>
                    <IncidentStatusBadge status={inc.resolutionStatus} />
                  </div>
                  <p className="text-xs text-[#334155]">{inc.description}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {formatJakartaDateTime(inc.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
          <h2 className="text-base font-bold text-[#0F172A]">
            Tiket Bantuan Umum ({tickets.length})
          </h2>
          {tickets.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              Belum ada tiket pertanyaan umum yang dikirim.
            </p>
          ) : (
            <ul className="divide-y divide-[#F1F5F9]">
              {tickets.map((t) => (
                <li key={t.id} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F172A]">
                      {t.topic}
                    </span>
                    <span className="rounded bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[11px] font-semibold text-[#059669]">
                      {t.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#334155]">{t.message}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {t.dormBuilding} • {formatJakartaDateTime(t.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </AppShell>
  );
}
