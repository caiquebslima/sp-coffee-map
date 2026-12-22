import type { Metadata, Viewport } from "next";
import { Figtree, Fraunces } from "next/font/google";
import { InlineScript } from "@/components/InlineScript";
import { themeScript } from "@/lib/theme-script";
import "./globals.css";
import { CookieBanner } from "@/components/CookieBanner";
import { VercelAnalytics } from "@/components/VercelAnalytics";

// Fraunces, a soft old-style serif, for names and titles; Figtree for everything you read and tap.
const title = Fraunces({ subsets: ["latin"], variable: "--font-title" });
const body = Figtree({ subsets: ["latin"], variable: "--font-body" });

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
    <html lang="pt-BR" className={`${title.variable} ${body.variable}`} suppressHydrationWarning>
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
