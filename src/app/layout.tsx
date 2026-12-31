import type { Metadata } from "next";
import { JetBrains_Mono, Roboto } from "next/font/google";
import "./globals.css";
import { ClientProviders } from "@/components/ClientProviders";

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BarangayForesight v0.4.0-beta — Material 3 Civic Radar",
  description:
    "Parallel, advisory-only financial early-warning radar, budget cross-checker, RA 10173 privacy guard, Gemini AI copilot, and SHA-256 tamper-evident ledger for Philippine barangays.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${roboto.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[var(--md-sys-color-surface)] font-sans text-[var(--md-sys-color-on-surface)] antialiased">
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
