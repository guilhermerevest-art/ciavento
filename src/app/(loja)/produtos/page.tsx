import { and, asc, eq, ilike, or, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageHead, ProductCard } from "@/components/ui";
import { getDb, products } from "@/db";
import { listCategories } from "@/lib/queries";

export const metadata: Metadata = { title: "Produtos" };

export default async function Products({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const category = typeof params.categoria === "string" ? params.categoria : "";
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const [categories, rows] = await Promise.all([
    listCategories(),
    getDb()
      .select()
      .from(products)
      .where(
        and(
          eq(products.active, true),
          category ? eq(products.category, category) : undefined,
          q ? or(ilike(products.name, pattern), ilike(products.description, pattern)) : undefined,
        ),
      )
      .orderBy(sql`${products.stock} = 0`, asc(products.name)),
  ]);
  return (
    <div className="wrap page">
      <PageHead title={category || "Produtos"}>
        <form className="inline-form" role="search">
          {category && <input type="hidden" name="categoria" value={category} />}
          <input type="search" name="q" defaultValue={q} placeholder="Buscar produto" aria-label="Buscar produto" />
          <button className="button button-quiet">Buscar</button>
        </form>
      </PageHead>
      {categories.length > 1 && (
        <nav className="tabs" aria-label="Categorias">
          <Link href="/produtos" aria-current={!category ? "page" : undefined}>Todos</Link>
          {categories.map((c) => (
            <Link key={c} href={`/produtos?categoria=${encodeURIComponent(c)}`} aria-current={c === category ? "page" : undefined}>{c}</Link>
          ))}
        </nav>
      )}
      {rows.length > 0 ? (
        <div className="product-grid">{rows.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      ) : (
        <Empty>
          <p>{q || category ? "Nenhum produto encontrado com esse filtro." : "Os produtos ainda não foram publicados."}</p>
          {(q || category) && <Link href="/produtos">Ver todos os produtos</Link>}
        </Empty>
      )}
    </div>
  );
}
