import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Smart Houseplant Nursery — IoT Microclimate & Plant Care",
  description:
    "Platform monitoring & otomatisasi iklim mikro berbasis IoT (ESP32, Wokwi, Blynk, Vercel & Supabase) untuk Anggrek Bulan dan tanaman hias rumahan.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="font-sans min-h-screen">{children}</body>
    </html>
  );
}
