import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { addToCartAction } from "@/actions/shop";
import { ActionForm } from "@/components/action-form";
import { Field, PageHead, ProductPhoto } from "@/components/ui";
import { getDb, products } from "@/db";
import { formatMoney } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

const find = cache(async (slug: string) => {
  const [row] = await getDb().select().from(products).where(and(eq(products.slug, slug), eq(products.active, true)));
  return row;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await find((await params).slug);
  return product ? { title: product.name, description: product.description.slice(0, 160) || undefined } : {};
}

export default async function ProductPage({ params }: Props) {
  const product = await find((await params).slug);
  if (!product) notFound();
  return (
    <div className="wrap page">
      <div className="product-page">
        <ProductPhoto product={product} eager />
        <div className="stack">
          <PageHead title={product.name} back={{ href: `/produtos?categoria=${encodeURIComponent(product.category)}`, label: product.category }} />
          <p className="price price-lg">{formatMoney(product.priceCents)}</p>
          {product.stock > 0 ? (
            <ActionForm action={addToCartAction}>
              <input type="hidden" name="productId" value={product.id} />
              <div className="row row-end">
                <Field label="Quantidade">
                  <input type="number" name="qty" defaultValue={1} min={1} max={Math.min(product.stock, 99)} className="qty" />
                </Field>
                <button className="button">Colocar no carrinho</button>
              </div>
            </ActionForm>
          ) : (
            <p className="notice">Este produto está esgotado.</p>
          )}
          <dl className="facts">
            {product.voltage && <div><dt>Tensão</dt><dd>{product.voltage}</dd></div>}
            {product.diameterCm && <div><dt>Diâmetro</dt><dd>{product.diameterCm} cm</dd></div>}
          </dl>
          {product.description && <p className="prewrap">{product.description}</p>}
        </div>
      </div>
    </div>
  );
}
