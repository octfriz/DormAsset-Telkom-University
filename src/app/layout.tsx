import type { Metadata, Viewport } from "next";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "./globals.css";
import { AnnouncerProvider } from "@/components/AnnouncerProvider";

export const metadata: Metadata = {
  title: "Dorm Asset - Manajemen Aset Asrama Telkom University",
  description:
    "Sistem Informasi Manajemen Aset Kolaboratif Asrama Telkom University dengan inspeksi berjenjang Jalur Mandiri dan Pos Senior Resident.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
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
