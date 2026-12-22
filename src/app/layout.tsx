import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bora um Café?",
  description: "Onde tomar café em São Paulo, e o que pedir.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
