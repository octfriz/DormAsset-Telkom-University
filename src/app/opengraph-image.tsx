import { ImageResponse } from "next/og";

export const alt =
  "Dorm Asset — Manajemen Peminjaman & Quality Check Aset Asrama Telkom University";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F8FAFC",
          padding: "56px 64px",
          fontFamily: "sans-serif",
          borderTop: "12px solid #ED1B24",
        }}
      >
        {/* Top Row: Brand */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "24px",
          }}
        >
          <div
            style={{
              width: "84px",
              height: "84px",
              borderRadius: "22px",
              background: "linear-gradient(135deg, #F4252E 0%, #B9112B 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 12px 28px rgba(237, 27, 36, 0.25)",
            }}
          >
            <svg
              width="46"
              height="46"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
              <path d="M9 14h6" />
              <path d="M9 17h4" />
            </svg>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <span
              style={{
                fontSize: "24px",
                fontWeight: 700,
                color: "#ED1B24",
                letterSpacing: "0.02em",
              }}
            >
              TELKOM UNIVERSITY DORMITORY
            </span>
            <span
              style={{
                fontSize: "48px",
                fontWeight: 800,
                color: "#0F172A",
                lineHeight: 1.1,
              }}
            >
              Dorm Asset
            </span>
          </div>
        </div>

        {/* Center Statement */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              fontSize: "38px",
              fontWeight: 700,
              color: "#0F172A",
              lineHeight: 1.25,
            }}
          >
            Peminjaman &amp; Pengelolaan Aset Asrama yang Transparan, Aman, dan Terverifikasi.
          </div>
          <div
            style={{
              fontSize: "24px",
              color: "#475569",
              lineHeight: 1.4,
            }}
          >
            Mendukung Jalur Mandiri antar-kamar serta inspeksi Quality Check 3-poin bersama Pos Piket Senior Resident.
          </div>
        </div>

        {/* Bottom Feature Pills */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "#FEF2F2",
              border: "2px solid #FECACA",
              borderRadius: "12px",
              padding: "12px 22px",
              color: "#C41230",
              fontSize: "20px",
              fontWeight: 700,
            }}
          >
            Jalur Mandiri • Serah-Terima Foto
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "#ECFDF5",
              border: "2px solid #A7F3D0",
              borderRadius: "12px",
              padding: "12px 22px",
              color: "#059669",
              fontSize: "20px",
              fontWeight: 700,
            }}
          >
            Pos Piket SR • QC Awal &amp; Kembali
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "#FFFFFF",
              border: "2px solid #E2E8F0",
              borderRadius: "12px",
              padding: "12px 22px",
              color: "#334155",
              fontSize: "20px",
              fontWeight: 700,
            }}
          >
            Gedung Putra 1-10 &amp; Putri A-F, 11-12
          </div>
        </div>
      </div>
    ),
    size
  );
}
