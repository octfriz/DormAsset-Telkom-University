export const PUTRA_BUILDINGS = [
  "Gedung Putra 1",
  "Gedung Putra 2",
  "Gedung Putra 3",
  "Gedung Putra 4",
  "Gedung Putra 5",
  "Gedung Putra 6",
  "Gedung Putra 7",
  "Gedung Putra 8",
  "Gedung Putra 9",
  "Gedung Putra 10",
] as const;

export const PUTRI_BUILDINGS = [
  "Gedung Putri A",
  "Gedung Putri B",
  "Gedung Putri C",
  "Gedung Putri D",
  "Gedung Putri E",
  "Gedung Putri F",
  "Gedung Putri 11",
  "Gedung Putri 12",
] as const;

export const DORM_BUILDINGS = [
  ...PUTRA_BUILDINGS,
  ...PUTRI_BUILDINGS,
] as const;

export function isPutraBuilding(building: string): boolean {
  return (PUTRA_BUILDINGS as readonly string[]).includes(building);
}

export function isPutriBuilding(building: string): boolean {
  return (PUTRI_BUILDINGS as readonly string[]).includes(building);
}

export const ASSET_CATEGORIES = [
  "Elektronik",
  "Perkakas Kamar",
  "Alat Masak",
  "Olahraga",
  "Perlengkapan Belajar",
] as const;

export const RISK_TIERS = ["UMUM", "ELEKTRONIK"] as const;
export type RiskTier = (typeof RISK_TIERS)[number];

export const TIER_PATHS = ["MANDIRI", "MIDMAN_SR"] as const;
export type TierPath = (typeof TIER_PATHS)[number];

export const ASSET_STATUSES = [
  "TERSEDIA",
  "SEDANG_DIPINJAM",
  "PERLU_PERBAIKAN",
  "NONAKTIF",
] as const;
export type AssetStatus = (typeof ASSET_STATUSES)[number];

export const LOAN_STATUSES = [
  "MENUNGGU_PERSETUJUAN",
  "MENUNGGU_DROP_SR",
  "LOLOS_QC_SIAP_DIAMBIL",
  "SEDANG_DIPINJAM",
  "MENUNGGU_QC_KEMBALI",
  "SELESAI",
  "DITOLAK",
  "DIBATALKAN_QC",
  "BERMASALAH",
] as const;
export type LoanStatus = (typeof LOAN_STATUSES)[number];

export const ISSUE_TYPES = ["RUSAK", "HILANG", "TERLAMBAT"] as const;
export type IssueType = (typeof ISSUE_TYPES)[number];

export const RESOLUTION_STATUSES = [
  "OPEN",
  "IN_MEDIATION",
  "RESOLVED",
  "CLEARANCE_LOCKED",
] as const;
export type ResolutionStatus = (typeof RESOLUTION_STATUSES)[number];

export const SR_DUTY_HOURS = {
  startHour: 16,
  endHour: 20,
  label: "16.00 – 20.00 WIB",
} as const;

export const REVIEW_TAGS = [
  "Tepat Waktu",
  "Barang Bersih",
  "Komunikatif",
  "Kondisi Prima",
  "Ramah",
] as const;

export const SENIOR_RESIDENT_DIRECTORY = [
  {
    building: "Gedung Putra 1 – 5",
    name: "Reza Pratama",
    room: "Gedung Putra 2 • Kamar 101 (Pos Piket)",
    whatsapp: "0812-3456-0019",
    hours: "16.00 – 20.00 WIB",
  },
  {
    building: "Gedung Putra 6 – 10",
    name: "Hilmi Fauzan",
    room: "Gedung Putra 7 • Kamar 101 (Pos Piket)",
    whatsapp: "0812-2201-4401",
    hours: "16.00 – 20.00 WIB",
  },
  {
    building: "Gedung Putri A – F",
    name: "Nadia Kusuma",
    room: "Gedung Putri C • Kamar 102 (Pos Piket)",
    whatsapp: "0813-9870-1120",
    hours: "16.00 – 20.00 WIB",
  },
  {
    building: "Gedung Putri 11 & 12",
    name: "Salsa Aulia",
    room: "Gedung Putri 11 • Kamar 101 (Pos Piket)",
    whatsapp: "0813-7742-9012",
    hours: "16.00 – 20.00 WIB",
  },
] as const;

export function isValidTelkomEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return (
    /^[^\s@]+@student\.telkomuniversity\.ac\.id$/.test(normalized) ||
    /^[^\s@]+@telkomuniversity\.ac\.id$/.test(normalized)
  );
}

export function getAssetStatusLabel(status: string): string {
  const map: Record<string, string> = {
    TERSEDIA: "Tersedia",
    SEDANG_DIPINJAM: "Sedang Dipinjam",
    PERLU_PERBAIKAN: "Perlu Perbaikan",
    NONAKTIF: "Nonaktif",
  };
  return map[status] ?? status;
}

export function getLoanStatusLabel(status: string): string {
  const map: Record<string, string> = {
    MENUNGGU_PERSETUJUAN: "Menunggu Persetujuan",
    MENUNGGU_DROP_SR: "Menunggu Drop ke Pos SR",
    LOLOS_QC_SIAP_DIAMBIL: "Lolos QC • Siap Diambil",
    SEDANG_DIPINJAM: "Sedang Dipinjam",
    MENUNGGU_QC_KEMBALI: "Menunggu QC Kembali",
    SELESAI: "Selesai",
    DITOLAK: "Ditolak Pemilik",
    DIBATALKAN_QC: "Dibatalkan (Gagal QC)",
    BERMASALAH: "Bermasalah / Eskalasi",
  };
  return map[status] ?? status;
}

export function getIssueTypeLabel(issueType: string): string {
  const map: Record<string, string> = {
    RUSAK: "Kerusakan Barang",
    HILANG: "Barang / Komponen Hilang",
    TERLAMBAT: "Keterlambatan Pengembalian",
  };
  return map[issueType] ?? issueType;
}

export function getResolutionStatusLabel(status: string): string {
  const map: Record<string, string> = {
    OPEN: "Laporan Baru",
    IN_MEDIATION: "Dalam Mediasi SR",
    RESOLVED: "Selesai",
    CLEARANCE_LOCKED: "Clearance Terkunci",
  };
  return map[status] ?? status;
}

export function getRoleLabel(role: string): string {
  const map: Record<string, string> = {
    STUDENT: "Mahasiswa",
    SENIOR_RESIDENT: "Senior Resident",
    ADMIN: "Admin Asrama",
  };
  return map[role] ?? role;
}
