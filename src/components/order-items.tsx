import type { Order } from "@/db";
import { formatMoney } from "@/lib/format";
import type { OrderItem } from "@/lib/queries";

export function OrderItems({ order, items }: { order: Order; items: OrderItem[] }) {
  return (
    <table className="table">
      <thead><tr><th>Produto</th><th className="num">Qtd.</th><th className="num">Total</th></tr></thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.productId}>
            <td>{item.name}</td>
            <td className="num">{item.qty}</td>
            <td className="num">{formatMoney(item.unitCents * item.qty)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr><td colSpan={2}>Produtos</td><td className="num">{formatMoney(order.subtotalCents)}</td></tr>
        {order.delivery === "entrega" && (
          <tr><td colSpan={2}>Frete</td><td className="num">{order.shippingCents === null ? "A confirmar" : formatMoney(order.shippingCents)}</td></tr>
        )}
        <tr className="total"><td colSpan={2}>Total</td><td className="num">{formatMoney(order.subtotalCents + (order.shippingCents ?? 0))}</td></tr>
      </tfoot>
    </table>
  );
}
