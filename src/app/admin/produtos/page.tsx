import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageHead } from "@/components/ui";
import { getDb, products } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Produtos" };

export default async function AdminProducts() {
  await requireAdmin();
  const rows = await getDb().select().from(products).orderBy(asc(products.name));
  return (
    <>
      <PageHead title="Produtos"><Link href="/admin/produtos/novo" className="button">Cadastrar produto</Link></PageHead>
      {rows.length ? (
        <div className="scroll">
          <table className="table">
            <thead><tr><th>Produto</th><th>Categoria</th><th className="num">Preço</th><th className="num">Estoque</th><th>No site</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td><Link href={`/admin/produtos/${p.id}`}>{p.name}</Link></td>
                  <td>{p.category}</td>
                  <td className="num">{formatMoney(p.priceCents)}</td>
                  <td className="num">{p.stock}</td>
                  <td>{p.active ? "Sim" : "Não"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty><p>Cadastre o primeiro produto para ele aparecer no site.</p></Empty>}
    </>
  );
}
