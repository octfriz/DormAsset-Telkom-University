-- PostgreSQL Migration-Ready Schema Reference for Dorm Asset (Telkom University)
-- Active runtime uses Prisma ORM (prisma/schema.prisma)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Tabel Pengguna (Terintegrasi Simulasi SSO Telkom University)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nim VARCHAR(20) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email_sso VARCHAR(120) UNIQUE NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('STUDENT', 'SENIOR_RESIDENT', 'ADMIN')),
    dorm_building VARCHAR(50) NOT NULL,
    room_number VARCHAR(20) NOT NULL,
    whatsapp_number VARCHAR(20) NOT NULL,
    trust_score DECIMAL(2,1) DEFAULT 5.0,
    total_completed_loans INT DEFAULT 0,
    is_clearance_locked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabel Aset / Barang
CREATE TABLE assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(50) NOT NULL,
    risk_tier VARCHAR(20) NOT NULL CHECK (risk_tier IN ('UMUM', 'ELEKTRONIK')),
    condition_initial VARCHAR(50) NOT NULL,
    defect_notes TEXT,
    max_duration_hours INT NOT NULL DEFAULT 24,
    photo_url TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'TERSEDIA' CHECK (
        status IN ('TERSEDIA', 'SEDANG_DIPINJAM', 'PERLU_PERBAIKAN', 'NONAKTIF')
    ),
    dorm_building VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tabel Transaksi Peminjaman (Loans)
CREATE TABLE loans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID REFERENCES assets(id) ON DELETE CASCADE,
    borrower_id UUID REFERENCES users(id),
    owner_id UUID REFERENCES users(id),
    tier_path VARCHAR(20) NOT NULL CHECK (tier_path IN ('MANDIRI', 'MIDMAN_SR')),
    purpose TEXT NOT NULL,
    start_time TIMESTAMP NOT NULL,
    due_time TIMESTAMP NOT NULL,
    returned_at TIMESTAMP,
    status VARCHAR(40) NOT NULL DEFAULT 'MENUNGGU_PERSETUJUAN' CHECK (
        status IN (
            'MENUNGGU_PERSETUJUAN',
            'MENUNGGU_DROP_SR',
            'LOLOS_QC_SIAP_DIAMBIL',
            'SEDANG_DIPINJAM',
            'MENUNGGU_QC_KEMBALI',
            'SELESAI',
            'DITOLAK',
            'DIBATALKAN_QC',
            'BERMASALAH'
        )
    ),
    handover_photo_url TEXT,
    return_photo_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Tabel Inspeksi Quality Check (Khusus Midman Senior Resident)
CREATE TABLE qc_inspections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    loan_id UUID REFERENCES loans(id) ON DELETE CASCADE,
    sr_inspector_id UUID REFERENCES users(id),
    stage VARCHAR(10) NOT NULL CHECK (stage IN ('AWAL', 'AKHIR')),
    check_physical_body BOOLEAN NOT NULL,
    check_cable_power BOOLEAN NOT NULL,
    check_completeness BOOLEAN NOT NULL,
    qc_photo_url TEXT NOT NULL,
    result VARCHAR(10) NOT NULL CHECK (result IN ('LOLOS', 'GAGAL')),
    notes TEXT,
    inspected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Tabel Laporan Insiden & Eskalasi Clearance
CREATE TABLE incident_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    loan_id UUID REFERENCES loans(id),
    reporter_id UUID REFERENCES users(id),
    assigned_sr_id UUID REFERENCES users(id),
    issue_type VARCHAR(20) NOT NULL CHECK (issue_type IN ('RUSAK', 'HILANG', 'TERLAMBAT')),
    description TEXT NOT NULL,
    evidence_photo_url TEXT,
    resolution_status VARCHAR(30) DEFAULT 'OPEN' CHECK (
        resolution_status IN ('OPEN', 'IN_MEDIATION', 'RESOLVED', 'CLEARANCE_LOCKED')
    ),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Tabel Ulasan & Reputasi
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    loan_id UUID REFERENCES loans(id),
    reviewer_id UUID REFERENCES users(id),
    target_user_id UUID REFERENCES users(id),
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    tags VARCHAR(100),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
