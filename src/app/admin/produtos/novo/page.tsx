import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { listCategories } from "@/lib/queries";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Cadastrar produto" };

export default async function NewProduct() {
  await requireAdmin();
  return (
    <>
      <PageHead title="Cadastrar produto" back={{ href: "/admin/produtos", label: "Produtos" }} />
      <ProductForm categories={await listCategories()} />
    </>
  );
}
