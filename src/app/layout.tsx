import type { Metadata, Viewport } from "next";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "./globals.css";
import { AnnouncerProvider } from "@/components/AnnouncerProvider";

function resolveAppBaseUrl(): URL {
  const explicit = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (explicit) {
    return new URL(explicit.startsWith("http") ? explicit : `https://${explicit}`);
  }
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return new URL(`https://${vercelProd}`);
  }
  const vercelPreview = process.env.VERCEL_URL?.trim();
  if (vercelPreview) {
    return new URL(`https://${vercelPreview}`);
  }
  return new URL("http://127.0.0.1:3000");
}

export const metadata: Metadata = {
  metadataBase: resolveAppBaseUrl(),
  title: {
    default: "Dorm Asset — Asrama Telkom University",
    template: "%s | Dorm Asset Telkom University",
  },
  applicationName: "Dorm Asset",
  description:
    "Sistem Informasi Manajemen Aset Kolaboratif Asrama Telkom University dengan inspeksi berjenjang Jalur Mandiri dan Pos Senior Resident.",
  keywords: [
    "Dorm Asset",
    "Telkom University",
    "Asrama Telkom University",
    "Peminjaman Barang Asrama",
    "Senior Resident",
    "Quality Check",
  ],
  authors: [{ name: "Dorm Asset Telkom University" }],
  icons: {
    icon: [
      { url: "/icon.svg?v=2", type: "image/svg+xml" },
      { url: "/icons/icon-32.png?v=2", type: "image/png", sizes: "32x32" },
      { url: "/icons/icon-192.png?v=2", type: "image/png", sizes: "192x192" },
      { url: "/favicon.ico?v=2", type: "image/x-icon" },
    ],
    shortcut: [{ url: "/favicon.ico?v=2", type: "image/x-icon" }],
    apple: [
      { url: "/apple-icon.png?v=2", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Dorm Asset Telkom University",
    title: "Dorm Asset — Manajemen Aset Asrama Telkom University",
    description:
      "Pinjam & kelola barang asrama Telkom University dengan Jalur Mandiri serta inspeksi Quality Check Senior Resident.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Dorm Asset — Manajemen Aset Asrama Telkom University",
    description:
      "Pinjam & kelola barang asrama Telkom University dengan Jalur Mandiri serta inspeksi Quality Check Senior Resident.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ED1B24",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-dvh bg-[#F8FAFC] text-[#0F172A] antialiased">
        <AnnouncerProvider>{children}</AnnouncerProvider>
      </body>
    </html>
  );
}
