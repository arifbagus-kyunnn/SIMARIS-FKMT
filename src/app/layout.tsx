import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIMARIS FKMT-G | Sistem Manajemen Sekretaris",
  description:
    "Sistem Manajemen Sekretaris Forum Komunikasi Mahasiswa Toili (FKMT) Gorontalo — Generator Surat, Amplop Massal, Absensi, Formulir, dan Arsip.",
  icons: {
    icon: "/icon.png",
    apple: "/logo-fkmt.jpeg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
