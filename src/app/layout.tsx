import type { Metadata, Viewport } from "next";
import { InlineScript } from "@/components/InlineScript";
import { themeScript } from "@/lib/theme-script";
import "./globals.css";
import { CookieBanner } from "@/components/CookieBanner";
import { VercelAnalytics } from "@/components/VercelAnalytics";

export const metadata: Metadata = {
  title: "Bora um Café?",
  description: "Onde tomar café em São Paulo, e o que pedir.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f1e8" },
    { media: "(prefers-color-scheme: dark)", color: "#18110d" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <InlineScript html={themeScript} />
      </head>
      <body>
        {children}
        <CookieBanner />
        <VercelAnalytics />
      </body>
    </html>
  );
}
