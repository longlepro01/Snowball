import type { Metadata, Viewport } from "next";
import "@fontsource-variable/nunito";
import { AppShell } from "@/components/AppShell";
import { SnowballProvider } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "Snowball",
  description: "Roll tiny tasks into big goals. Points, streaks and badges keep you going.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f6ff" },
    { media: "(prefers-color-scheme: dark)", color: "#12162b" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <SnowballProvider>
          <AppShell>{children}</AppShell>
        </SnowballProvider>
      </body>
    </html>
  );
}
