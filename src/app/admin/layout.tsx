import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { logoutAction } from "@/actions/account";
import { Logo } from "@/components/logo";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="admin">
      <header className="admin-nav">
        <Link href="/admin" className="logo"><Logo label="Cia do Vento, início do admin" /></Link>
        <nav aria-label="Admin">
          <Link href="/admin/servicos">Ordens de serviço</Link>
          <Link href="/admin/pedidos">Pedidos</Link>
          <Link href="/admin/produtos">Produtos</Link>
          <Link href="/admin/clientes">Clientes</Link>
          <Link href="/admin/whatsapp">WhatsApp</Link>
          <Link href="/admin/loja">Dados da loja</Link>
        </nav>
        <div className="admin-nav-end">
          <Link href="/">Ver site</Link>
          <form action={logoutAction}><button className="link-button">Sair</button></form>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
