import type { Metadata } from "next";
import "./globals.css";
import { ClientProviders } from "@/components/ClientProviders";

export const metadata: Metadata = {
  title: "BarangayForesight v0.6.2-beta, Barangay Budget and Records Helper",
  description:
    "Advisory budget checker, privacy guard, locked record log, memo assistant, and one-page meeting briefs for Philippine barangays.",
  icons: {
    icon: [
      { url: "/brand/logo-mark.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: "/brand/logo-mark-512.png",
    shortcut: "/brand/logo-mark.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Roboto:wght@400;500;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[var(--md-sys-color-surface)] font-sans text-[var(--md-sys-color-on-surface)] antialiased">
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
