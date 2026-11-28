import type { Metadata } from "next";
import "./globals.css";
import SpinningFavicon from "@/components/SpinningFavicon";

export const metadata: Metadata = {
  title: "Total Tyre Control (TTC) — Mining & OTR",
  description:
    "Sistem manajemen siklus hidup ban OTR tambang: Master Ban, Posisi Roda Interaktif, Movement, Inspeksi PSI/RTD, Scrap Analysis, dan CPH.",
  icons: {
    icon: "/tyre-icon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-950 text-slate-100">
        <SpinningFavicon />
        {children}
      </body>
    </html>
  );
}
