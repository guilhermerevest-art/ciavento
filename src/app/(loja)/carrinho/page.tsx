import type { Metadata } from "next";
import Link from "next/link";
import { setCartQtyAction } from "@/actions/shop";
import { ActionForm } from "@/components/action-form";
import { Empty, PageHead, ProductPhoto } from "@/components/ui";
import { loadCart } from "@/lib/cart";
import { formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Carrinho" };

export default async function CartPage() {
  const cart = await loadCart();
  return (
    <div className="wrap page">
      <PageHead title="Carrinho" />
      {cart.items.length === 0 ? (
        <Empty>
          <p>Seu carrinho está vazio.</p>
          <Link href="/produtos" className="button">Ver produtos</Link>
        </Empty>
      ) : (
        <div className="columns">
          <ul className="cart">
            {cart.items.map(({ product, qty, problem }) => (
              <li key={product.id}>
                <ProductPhoto product={product} />
                <div className="cart-body">
                  <Link href={`/produtos/${product.slug}`}>{product.name}</Link>
                  <span className="muted">{formatMoney(product.priceCents)} cada</span>
                  {problem && <p className="notice notice-error">{problem}</p>}
                  <div className="row">
                    <ActionForm action={setCartQtyAction} className="inline-form" key={qty}>
                      <input type="hidden" name="productId" value={product.id} />
                      <input type="number" name="qty" defaultValue={qty} min={1} max={99} className="qty" aria-label={`Quantidade de ${product.name}`} />
                      <button className="button button-quiet">Atualizar</button>
                    </ActionForm>
                    <ActionForm action={setCartQtyAction} className="inline-form">
                      <input type="hidden" name="productId" value={product.id} />
                      <input type="hidden" name="qty" value={0} />
                      <button className="link-button">Remover<span className="sr-only"> {product.name}</span></button>
                    </ActionForm>
                  </div>
                </div>
                <strong className="cart-total">{formatMoney(product.priceCents * qty)}</strong>
              </li>
            ))}
          </ul>
          <aside className="panel stack">
            <p className="sum"><span>Produtos</span><strong>{formatMoney(cart.subtotalCents)}</strong></p>
            <p className="muted">Retirar na loja não tem custo. Para entrega, a loja informa o frete depois do pedido e antes do pagamento.</p>
            {cart.ready ? (
              <Link href="/finalizar" className="button">Continuar</Link>
            ) : (
              <p className="notice notice-error">Ajuste os itens indicados para continuar.</p>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
