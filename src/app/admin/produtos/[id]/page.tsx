import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/ui";
import { getDb, products } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { parseId } from "@/lib/form";
import { listCategories } from "@/lib/queries";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Editar produto" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = parseId((await params).id);
  const [product] = id ? await getDb().select().from(products).where(eq(products.id, id)) : [];
  if (!product) notFound();
  return (
    <>
      <PageHead title={product.name} back={{ href: "/admin/produtos", label: "Produtos" }}>
        {product.active && <Link href={`/produtos/${product.slug}`} className="button button-quiet">Ver no site</Link>}
      </PageHead>
      <ProductForm product={product} categories={await listCategories()} />
    </>
  );
}
