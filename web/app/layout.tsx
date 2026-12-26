import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { AppShell } from "@/components/AppShell";
import { SnowballProvider } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "Snowball",
  description: "Turn small tasks into unstoppable progress.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f8fc" },
    { media: "(prefers-color-scheme: dark)", color: "#070d1c" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="font-sans antialiased">
        <SnowballProvider>
          <AppShell>{children}</AppShell>
        </SnowballProvider>
      </body>
    </html>
  );
}
