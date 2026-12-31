import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { placeOrderAction } from "@/actions/shop";
import { ActionForm } from "@/components/action-form";
import { Field, PageHead } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { loadCart } from "@/lib/cart";
import { formatMoney } from "@/lib/format";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Finalizar pedido" };

export default async function Checkout() {
  await requireUser("/finalizar");
  const [cart, store] = await Promise.all([loadCart(), getStore()]);
  if (!cart.ready) redirect("/carrinho");
  return (
    <div className="wrap page">
      <PageHead title="Finalizar pedido" back={{ href: "/carrinho", label: "Carrinho" }} />
      <ActionForm action={placeOrderAction} className="columns checkout">
        <input type="hidden" name="subtotal" value={cart.subtotalCents} />
        <div className="stack-lg">
          <fieldset className="panel stack">
            <legend>Como você quer receber</legend>
            <label className="choice">
              <input type="radio" name="delivery" value="retirada" defaultChecked />
              <span><strong>Retirar na loja</strong>{store.address && <small>{store.address}</small>}</span>
            </label>
            <label className="choice">
              <input type="radio" name="delivery" value="entrega" />
              <span><strong>Receber em casa</strong><small>A loja informa o frete antes de você pagar.</small></span>
            </label>
            <div className="only-delivery">
              <Field label="Endereço de entrega" hint="Rua, número, complemento, bairro, cidade e CEP.">
                <textarea name="address" rows={2} maxLength={300} autoComplete="street-address" />
              </Field>
            </div>
          </fieldset>
          <fieldset className="panel stack">
            <legend>Como você quer pagar</legend>
            <label className="choice">
              <input type="radio" name="payment" value="pix" defaultChecked />
              <span><strong>Pix</strong><small>A chave aparece na página do pedido. A loja confirma o recebimento.</small></span>
            </label>
            <label className="choice only-pickup">
              <input type="radio" name="payment" value="na_retirada" />
              <span><strong>Na retirada</strong><small>Você paga quando buscar o produto na loja.</small></span>
            </label>
          </fieldset>
          <Field label="Observações (opcional)">
            <textarea name="notes" rows={2} maxLength={500} />
          </Field>
        </div>
        <aside className="panel stack">
          <ul className="summary">
            {cart.items.map(({ product, qty }) => (
              <li key={product.id}><span>{qty} × {product.name}</span><span>{formatMoney(product.priceCents * qty)}</span></li>
            ))}
          </ul>
          <p className="sum"><span>Produtos</span><strong>{formatMoney(cart.subtotalCents)}</strong></p>
          <button className="button">Fazer pedido</button>
        </aside>
      </ActionForm>
    </div>
  );
}
