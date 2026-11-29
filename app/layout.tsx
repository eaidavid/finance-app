import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorker } from "@/components/service-worker";
import { InstallGate } from "@/components/install-gate";

export const metadata: Metadata = {
  title: "Grana",
  description: "Seu dinheiro organizado. Sobra mais todo mês.",
  applicationName: "Grana",
  appleWebApp: { capable: true, title: "Grana", statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#F6F7F5" }, { media: "(prefers-color-scheme: dark)", color: "#0A100D" }],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <InstallGate>{children}</InstallGate>
        <ServiceWorker />
      </body>
    </html>
  );
}
