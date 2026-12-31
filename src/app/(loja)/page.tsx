import { and, desc, eq, gt } from "drizzle-orm";
import Link from "next/link";
import { trackAction } from "@/actions/account";
import { InteractiveFan } from "@/components/fan";
import { ProductCard } from "@/components/ui";
import { getDb, products } from "@/db";

export default async function Home() {
  const featured = await getDb()
    .select()
    .from(products)
    .where(and(eq(products.active, true), gt(products.stock, 0)))
    .orderBy(desc(products.id))
    .limit(4);
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>Um ventilador novo, ou o seu girando de novo.</h1>
            <p>Vendemos, consertamos e fazemos a manutenção. Você compra pelo site e acompanha o conserto passo a passo.</p>
            <div className="row">
              <Link href="/produtos" className="button button-sun">Ver ventiladores</Link>
              <Link href="/servicos" className="button button-outline">Pedir um conserto</Link>
            </div>
          </div>
          <InteractiveFan />
        </div>
      </section>

      {featured.length > 0 && (
        <section className="wrap section">
          <div className="section-head">
            <h2>Chegaram há pouco</h2>
            <Link href="/produtos">Ver todos os produtos</Link>
          </div>
          <div className="product-grid">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}

      <section className="track-band">
        <div className="wrap">
          <div>
            <h2>Seu ventilador está com a gente?</h2>
            <p>Digite o código da ordem de serviço para ver em que etapa ele está.</p>
          </div>
          <form action={trackAction} className="inline-form">
            <input name="code" required placeholder="Ex.: K7M2P-9XQRT" aria-label="Código da ordem de serviço" autoComplete="off" />
            <button className="button">Acompanhar</button>
          </form>
        </div>
      </section>
    </>
  );
}
