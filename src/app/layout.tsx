import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { appUrl } from "@/lib/store";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: { default: "Cia do Vento | Ventiladores, assistência e manutenção", template: "%s | Cia do Vento" },
  description: "Venda de ventiladores e exaustores, assistência técnica e manutenção. Compre pelo site e acompanhe seu conserto.",
};

// Todas as páginas dependem do banco ou da sessão.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
