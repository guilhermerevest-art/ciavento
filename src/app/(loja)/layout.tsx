import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { getUser } from "@/lib/auth";
import { readCart } from "@/lib/cart";
import { whatsappUrl } from "@/lib/format";
import { getStore } from "@/lib/store";

export default async function StoreLayout({ children }: { children: ReactNode }) {
  const [store, user, cart] = await Promise.all([getStore(), getUser(), readCart()]);
  const count = cart.reduce((sum, line) => sum + line.qty, 0);
  const whatsapp = whatsappUrl(store.whatsapp);
  return (
    <>
      <a href="#conteudo" className="skip">Pular para o conteúdo</a>
      <header className="site-header">
        <div className="wrap">
          <Link href="/" className="logo"><Logo label={`${store.name}, página inicial`} /></Link>
          <nav aria-label="Principal">
            <Link href="/produtos">Produtos</Link>
            <Link href="/servicos">Assistência</Link>
            <Link href="/acompanhar">Acompanhar conserto</Link>
          </nav>
          <nav aria-label="Sua conta" className="nav-end">
            {user?.role === "admin" && <Link href="/admin">Admin</Link>}
            <Link href={user ? "/conta" : "/entrar"}>{user ? "Minha conta" : "Entrar"}</Link>
            <Link href="/carrinho" className="cart-link">Carrinho{count > 0 && <b>{count}</b>}</Link>
          </nav>
        </div>
      </header>
      <main id="conteudo">{children}</main>
      <footer className="site-footer">
        <div className="wrap">
          <div>
            <Logo label={store.name} />
            <p>Qualidade que gira com você.</p>
          </div>
          {(store.address || store.hours) && (
            <div>
              <h2>Loja</h2>
              <p className="prewrap">{[store.address, store.hours].filter(Boolean).join("\n")}</p>
            </div>
          )}
          {(whatsapp || store.email) && (
            <div>
              <h2>Contato</h2>
              {whatsapp && <p><a href={whatsapp}>WhatsApp {store.whatsapp}</a></p>}
              {store.email && <p><a href={`mailto:${store.email}`}>{store.email}</a></p>}
            </div>
          )}
        </div>
      </footer>
    </>
  );
}
