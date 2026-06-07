import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Monitor - Live Global Event Map",
  description: "A global event monitor with map layers, markets, aircraft, maritime traffic, and local summaries.",
  icons: {
    icon: "data:image/svg+xml,%3Csvg viewBox='0 0 64 64' fill='none'%3E%3Crect width='64' height='64' rx='14' fill='%230a0a0a'/%3E%3Ccircle cx='32' cy='32' r='21' stroke='%23cdfd2e' stroke-width='5'/%3E%3Ccircle cx='32' cy='32' r='5' fill='%23cdfd2e'/%3E%3C/svg%3E",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
