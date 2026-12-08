# Dorm Asset — Sistem Informasi Manajemen Aset Kolaboratif Asrama Telkom University

Aplikasi web *full-stack* untuk peminjaman barang antar-penghuni asrama Telkom University dengan alur kerja **Tiered Inspection** (*Jalur Mandiri* dan *Jalur Perantara Senior Resident / Midman QC*).

## Fitur Utama

- **Simulasi Portal SSO Telkom University (`/login`):** Validasi domain kampus (`@student.telkomuniversity.ac.id` dan `@telkomuniversity.ac.id`), menolak email umum, serta menyediakan tombol *Quick Demo Login* untuk Mahasiswa Peminjam/Pemilik dan Senior Resident.
- **Katalog Aset & Filter Real-Time (`/dashboard`):** Pencarian instan, filter gedung (*Semua Gedung*, *Gedung Saya*, *Putra*, *Putri*), filter kategori, kartu 4:3, serta modal pengajuan pinjam dengan penentuan jalur otomatis.
- **Pelacakan Siklus Pinjam (`/peminjaman-aktif`):** *Stepper* 4 langkah (*Jalur Mandiri*) atau 6 langkah (*Jalur Pos SR*), penghitung mundur dinamis berbasis `Temporal` + `Intl.DurationFormat`, unggah foto serah terima & pengembalian ke penyimpanan lokal `/uploads`, dan fitur ulasan yang memperbarui `trust_score`.
- **Mode Pemilik (`/aset-saya`):** Pendaftaran aset baru dengan penentuan risiko otomatis (`ELEKTRONIK` wajib melalui Pos SR), manajemen status aset, serta persetujuan permintaan masuk.
- **Portal Senior Resident / Midman (`/pos-sr`):** Antrean QC Awal (3-poin checklist + unggah foto), Antrean QC Kembali dengan perbandingan berdampingan (*side-by-side*), serta manajemen Insiden & **Clearance Lock** (kunci Surat Bebas Asrama).
- **Pusat Bantuan (`/pusat-bantuan`):** Direktori kontak Senior Resident per gedung, panduan tata tertib, dan formulir pelaporan insiden maupun tiket bantuan umum.

## Akun Demo Awal (Seed Data)

1. **Fikri Ramadhan** (`STUDENT`) — `fikri.ramadhan@student.telkomuniversity.ac.id` | NIM `1301230045` | Gedung Putra 2 - Kamar 304
2. **Anisa Rahma** (`STUDENT`) — `anisa.rahma@student.telkomuniversity.ac.id` | NIM `1302230112` | Gedung Putri C - Kamar 108
3. **Bagas Dwi** (`STUDENT`) — `bagas.dwi@student.telkomuniversity.ac.id` | NIM `1301230088` | Gedung Putra 5 - Kamar 201
4. **Reza Pratama** (`SENIOR_RESIDENT`) — `reza.pratama@telkomuniversity.ac.id` | NIM `1301210019` | Gedung Putra 2 - Kamar 101 (Pos Piket)

## Menjalankan Proyek Secara Lokal

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Skema PostgreSQL referensi tersedia di `prisma/schema.sql`, sedangkan skema aktif Prisma ORM berada di `prisma/schema.prisma`.
