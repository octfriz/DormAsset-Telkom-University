"use client";

import React, { useId, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Star,
  UserCheck,
} from "lucide-react";
import type { UserSummary } from "@/types/dorm";
import { isValidTelkomEmail } from "@/lib/constants";
import { useAnnouncer } from "./AnnouncerProvider";
import { BrandMark } from "./BrandMark";

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function getDemoPersonaTag(u: UserSummary): string {
  if (u.role === "SENIOR_RESIDENT") return "Petugas QC Pos Piket";
  if (u.nim === "1301230045") return "Peminjam & Pemilik Aktif";
  if (u.nim === "1302230112") return "Pemilik Barang Elektronik";
  return "Peminjam (Jatuh Tempo Dekat)";
}

export function LoginView({ demoUsers }: { demoUsers: UserSummary[] }) {
  const router = useRouter();
  const { announce } = useAnnouncer();
  const emailId = useId();
  const emailHintId = useId();
  const emailErrId = useId();
  const passId = useId();

  const [emailSso, setEmailSso] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const validateEmailField = (val: string) => {
    const trimmed = val.trim();
    if (!trimmed) {
      return "Email SSO Telkom University wajib diisi.";
    }
    if (!isValidTelkomEmail(trimmed)) {
      return "Gunakan domain @student.telkomuniversity.ac.id atau @telkomuniversity.ac.id (email umum seperti @gmail.com ditolak).";
    }
    return null;
  };

  const handleSsoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailTouched(true);
    const err = validateEmailField(emailSso);
    setEmailError(err);
    setSubmitError(null);

    if (err) {
      document.getElementById(emailId)?.focus();
      announce(err, "error");
      return;
    }

    if (!password || password.trim().length < 4) {
      setSubmitError("Masukkan kata sandi SSO minimal 4 karakter.");
      document.getElementById(passId)?.focus();
      return;
    }

    setLoadingId("sso");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailSso, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Autentikasi SSO gagal.");
        announce(data.error || "Autentikasi SSO gagal.", "error");
        return;
      }
      announce(`Selamat datang, ${data.user.fullName}`, "success");
      router.push(
        data.user.role === "SENIOR_RESIDENT" ? "/pos-sr" : "/dashboard"
      );
      router.refresh();
    } catch {
      setSubmitError("Gagal terhubung ke layanan SSO.");
    } finally {
      setLoadingId(null);
    }
  };

  const handleQuickDemo = async (user: UserSummary) => {
    setLoadingId(user.id);
    setSubmitError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoUserId: user.id }),
      });
      if (!res.ok) {
        const data = await res.json();
        setSubmitError(data.error || "Gagal masuk dengan akun demo.");
        return;
      }
      announce(`Masuk sebagai ${user.fullName}`, "success");
      router.push(user.role === "SENIOR_RESIDENT" ? "/pos-sr" : "/dashboard");
      router.refresh();
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="min-h-dvh login-hero-backdrop flex flex-col">
      <header className="border-b border-[#E2E8F0] bg-white/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="group flex items-center gap-3">
            <BrandMark />
            <div>
              <p className="text-base font-bold text-[#0F172A] leading-tight">
                Dorm Asset
              </p>
              <p className="text-xs text-[#64748B]">
                Asrama Mahasiswa Telkom University • Bandung
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#334155]">
              10 Gedung Putra &amp; 8 Gedung Putri
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 text-xs font-semibold text-[#C41230]">
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Portal SSO Kampus</span>
            </span>
          </div>
        </div>
      </header>

      <main className="page-reveal flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Column: Dorm Asset Info & Tiered Inspection Overview */}
        <section className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#C41230]">
              Sistem Informasi Manajemen Aset Kolaboratif
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight leading-snug">
              Pinjam-Pakai Perlengkapan Asrama Aman, Terdata, dan Bergaransi QC
            </h1>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              Dorm Asset menghubungkan penghuni Gedung Putra (1–10) &amp; Gedung
              Putri (A–F, 11–12) Telkom University dengan mekanisme{" "}
              <strong className="text-[#0F172A]">Tiered Inspection</strong> agar
              pemilik barang tenang dan peminjam terlindungi dari risiko
              kerusakan bawaan.
            </p>
          </div>

          {/* Two-Track Flow Cards */}
          <div className="stagger-short grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="dorm-card rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#334155]">
                  <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Jalur Mandiri</span>
                </span>
                <span className="text-[11px] font-bold text-[#64748B]">
                  4 Tahap
                </span>
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">
                Untuk perkakas kamar, olahraga, dan barang umum non-listrik.
              </p>
              <ol className="text-[11px] text-[#334155] space-y-1 border-t border-[#F1F5F9] pt-2">
                <li>1. Ajukan &amp; disetujui pemilik</li>
                <li>2. Unggah foto awal untuk aktifkan timer</li>
                <li>3. Pakai sesuai batas waktu</li>
                <li>4. Unggah foto kembali &amp; ulasan</li>
              </ol>
            </div>

            <div className="dorm-card rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FDE68A] bg-white px-2.5 py-1 text-xs font-semibold text-[#B45309]">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pos Senior Resident</span>
                </span>
                <span className="text-[11px] font-bold text-[#B45309]">
                  6 Tahap QC
                </span>
              </div>
              <p className="text-xs text-[#78350F] leading-relaxed">
                Wajib untuk setrika, panci listrik, &amp; elektronik di Pos Piket{" "}
                <strong>16.00 – 20.00 WIB</strong>.
              </p>
              <ol className="text-[11px] text-[#78350F] space-y-1 border-t border-[#FDE68A] pt-2">
                <li>1. Pemilik titip ke Pos Piket SR</li>
                <li>2. SR uji 3-poin QC &amp; foto awal</li>
                <li>3. Peminjam ambil jika Lolos QC</li>
                <li>4. SR bandingkan foto saat kembali</li>
              </ol>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-bold text-[#0F172A]">
              Tata Tertib &amp; Integritas Surat Bebas Asrama
            </h2>
            <ul className="text-xs sm:text-sm text-[#475569] space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="w-4 h-4 text-[#059669] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Hanya menerima email resmi SSO Telkom University
                  (@student.telkomuniversity.ac.id / @telkomuniversity.ac.id).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="w-4 h-4 text-[#059669] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Seluruh bukti foto kondisi awal, QC SR, dan pengembalian
                  tersimpan permanen untuk mencegah sengketa kerusakan.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="w-4 h-4 text-[#059669] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Pelanggaran atau kerusakan tanpa penyelesaian memicu{" "}
                  <strong>Clearance Lock</strong> hingga dimediasi oleh Senior
                  Resident.
                </span>
              </li>
            </ul>
          </div>
        </section>

        {/* Right Column: Quick Demo Personas + SSO Login Form */}
        <section className="lg:col-span-6 space-y-5">
          {/* Quick Demo Login Cards (Placed high for seamless presentation!) */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  Login Cepat Akun Demo (Siap Presentasi)
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Klik salah satu persona di bawah untuk langsung menguji peran
                  Peminjam, Pemilik, atau Senior Resident Midman.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-bold text-[#059669] shrink-0">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#059669]" />
                </span>
                <span>1-Klik Masuk</span>
              </span>
            </div>

            <div className="stagger-short grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {demoUsers.map((u) => {
                const isSr = u.role === "SENIOR_RESIDENT";
                const isLoading = loadingId === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    disabled={loadingId !== null}
                    onClick={() => handleQuickDemo(u)}
                    className="dorm-card btn-tactile group text-left rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white hover:border-[#ED1B24] p-3.5 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                            isSr
                              ? "bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]"
                              : "bg-[#FEF2F2] text-[#C41230] border border-[#FECACA]"
                          }`}
                        >
                          {getInitials(u.fullName)}
                        </span>
                        <div className="min-w-0">
                          <span className="block text-sm font-bold text-[#0F172A] truncate group-hover:text-[#C41230]">
                            {u.fullName}
                          </span>
                          <span className="block text-[11px] font-medium text-[#475569] truncate">
                            {getDemoPersonaTag(u)}
                          </span>
                        </div>
                      </div>
                      {isLoading ? (
                        <Loader2
                          className="w-4 h-4 animate-spin text-[#ED1B24] shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <ArrowRight
                          className="w-4 h-4 text-[#94A3B8] group-hover:text-[#ED1B24] group-hover:translate-x-0.5 transition-all motion-reduce:transform-none shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#E2E8F0]/80 text-[11px]">
                      <span className="text-[#475569] truncate">
                        {u.dormBuilding} • {u.roomNumber}
                      </span>
                      <span className="inline-flex items-center gap-0.5 font-bold text-[#0F172A] shrink-0">
                        <Star
                          className="w-3 h-3 text-[#D97706] fill-[#D97706]"
                          aria-hidden="true"
                        />
                        {u.trustScore.toFixed(1)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Standard SSO Form */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                Masuk Manual via Email SSO Telkom University
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Validasi domain kampus aktif (email umum seperti @gmail.com
                otomatis ditolak).
              </p>
            </div>

            {submitError ? (
              <div
                role="alert"
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#DC2626]"
              >
                <AlertTriangle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{submitError}</span>
              </div>
            ) : null}

            <form onSubmit={handleSsoSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor={emailId}
                  className="block text-sm font-semibold text-[#0F172A]"
                >
                  Email SSO Kampus <span className="text-[#DC2626]">*</span>
                </label>
                <p id={emailHintId} className="text-xs text-[#64748B] mt-0.5 mb-1.5">
                  Contoh: fikri.ramadhan@student.telkomuniversity.ac.id
                </p>
                <input
                  id={emailId}
                  name="emailSso"
                  type="email"
                  required
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={emailSso}
                  onChange={(e) => {
                    const next = e.target.value;
                    setEmailSso(next);
                    if (emailTouched) {
                      setEmailError(validateEmailField(next));
                    }
                  }}
                  onBlur={() => {
                    setEmailTouched(true);
                    setEmailError(validateEmailField(emailSso));
                  }}
                  aria-invalid={emailError ? "true" : "false"}
                  aria-describedby={
                    emailError ? `${emailHintId} ${emailErrId}` : emailHintId
                  }
                  placeholder="nama@student.telkomuniversity.ac.id"
                  className={`field-input ${
                    emailError ? "user-invalid-fallback" : ""
                  }`}
                />
                {emailError ? (
                  <p id={emailErrId} className="text-xs font-medium text-[#DC2626] mt-1">
                    {emailError}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor={passId}
                  className="block text-sm font-semibold text-[#0F172A] mb-1.5"
                >
                  Kata Sandi SSO <span className="text-[#DC2626]">*</span>
                </label>
                <div className="relative">
                  <input
                    id={passId}
                    name="password"
                    type={showPass ? "text" : "password"}
                    required
                    minLength={4}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi SSO (min. 4 karakter)"
                    className="field-input pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    aria-pressed={showPass}
                    aria-label={
                      showPass ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#64748B] hover:text-[#0F172A] rounded"
                  >
                    {showPass ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loadingId !== null}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#ED1B24] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C41230] disabled:opacity-60 min-h-[44px]"
              >
                {loadingId === "sso" ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : null}
                <span>Masuk Portal SSO Tel-U</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
