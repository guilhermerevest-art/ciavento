import Link from "next/link";
import type { ReactNode } from "react";
import type { Product } from "@/db";
import { formatDateTime, formatMoney } from "@/lib/format";
import { ORDER_LABEL, SERVICE_LABEL, type OrderStatus, type ServiceStatus } from "@/lib/status";
import { FanDrawing } from "./fan";

export function OrderBadge({ status }: { status: OrderStatus }) {
  const { label, tone } = ORDER_LABEL[status];
  return <span className={`badge badge-${tone}`}>{label}</span>;
}

export function ServiceBadge({ status }: { status: ServiceStatus }) {
  const { label, tone } = SERVICE_LABEL[status];
  return <span className={`badge badge-${tone}`}>{label}</span>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function PageHead({ title, back, children }: { title: string; back?: { href: string; label: string }; children?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        {back && <Link href={back.href} className="back">{back.label}</Link>}
        <h1>{title}</h1>
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

export function ProductPhoto({ product, eager }: { product: Pick<Product, "imageId" | "name">; eager?: boolean }) {
  return (
    <div className="photo">
      {product.imageId ? (
        // A foto vem do banco já no tamanho enviado; o otimizador do Next não ajudaria aqui.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/imagens/${product.imageId}`} alt={product.name} loading={eager ? "eager" : "lazy"} />
      ) : (
        <FanDrawing />
      )}
    </div>
  );
}

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/produtos/${product.slug}`} className="product-card">
      <ProductPhoto product={product} />
      <div className="product-info">
        <h3>{product.name}</h3>
        <p className="muted">{[product.category, product.voltage].filter(Boolean).join(", ")}</p>
        <p className="price">{product.stock > 0 ? formatMoney(product.priceCents) : <span className="muted">Esgotado</span>}</p>
      </div>
    </Link>
  );
}

type Event = { id: number; note: string; createdAt: Date; internal?: boolean; label: string };

/** Histórico, do mais recente para o mais antigo. */
export function Timeline({ events }: { events: Event[] }) {
  return (
    <ol className="timeline">
      {events.map((event) => (
        <li key={event.id}>
          <strong>{event.label}</strong>
          {event.internal && <span className="badge badge-neutral">Nota interna</span>}
          <time dateTime={event.createdAt.toISOString()}>{formatDateTime(event.createdAt)}</time>
          {event.note && <p>{event.note}</p>}
        </li>
      ))}
    </ol>
  );
}
