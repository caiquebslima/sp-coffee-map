import type { Metadata, Viewport } from "next";
import { InlineScript } from "@/components/InlineScript";
import { SITE } from "@/lib/site";
import { themeScript } from "@/lib/theme-script";
import "./globals.css";
import { CookieBanner } from "@/components/CookieBanner";
import { VercelAnalytics } from "@/components/VercelAnalytics";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  // Proves to Google Search Console that the site is ours. Public by design.
  verification: { google: "XvIx2duzVxpo7d0juU_pIGimkwGy8Hvae_31d4G9h9w" },
  title: "Bora um Café? Cafés em São Paulo: onde ir e o que pedir",
  description:
    "Mapa de cafeterias em São Paulo com o que os visitantes gostaram: matcha, chás, opções veganas e mais.",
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
