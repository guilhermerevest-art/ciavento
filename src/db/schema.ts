import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { ORDER_STATUSES, SERVICE_KINDS, SERVICE_STATUSES } from "../lib/status";

// Todos os valores em dinheiro são inteiros em centavos.

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
const at = (name: string) => timestamp(name, { withTimezone: true });

export const roleEnum = pgEnum("user_role", ["cliente", "admin"]);
export const orderStatusEnum = pgEnum("order_status", ORDER_STATUSES);
export const deliveryEnum = pgEnum("delivery_method", ["retirada", "entrega"]);
export const paymentEnum = pgEnum("payment_method", ["pix", "na_retirada"]);
export const serviceStatusEnum = pgEnum("service_status", SERVICE_STATUSES);
export const serviceKindEnum = pgEnum("service_kind", SERVICE_KINDS);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  /** Sempre em minúsculas. */
  email: text("email").notNull().unique(),
  phone: text("phone").notNull().default(""),
  /** Nulo quando a loja cadastrou o cliente e ele ainda não criou a senha. */
  passwordHash: text("password_hash"),
  role: roleEnum("role").notNull().default("cliente"),
  createdAt: at("created_at").notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: at("expires_at").notNull(),
});

/** Links de uso único que a loja gera para o cliente criar ou trocar a senha. */
export const passwordLinks = pgTable("password_links", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: at("expires_at").notNull(),
});

export const attempts = pgTable(
  "attempts",
  { id: serial("id").primaryKey(), key: text("key").notNull(), createdAt: at("created_at").notNull().defaultNow() },
  (t) => [index("attempts_key_idx").on(t.key, t.createdAt)],
);

export const images = pgTable("images", {
  id: uuid("id").primaryKey().defaultRandom(),
  mime: text("mime").notNull(),
  data: bytea("data").notNull(),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    category: text("category").notNull(),
    description: text("description").notNull().default(""),
    voltage: text("voltage").notNull().default(""),
    diameterCm: integer("diameter_cm"),
    priceCents: integer("price_cents").notNull(),
    stock: integer("stock").notNull().default(0),
    active: boolean("active").notNull().default(true),
    imageId: uuid("image_id").references(() => images.id, { onDelete: "set null" }),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [check("products_price_positive", sql`${t.priceCents} > 0`), check("products_stock_positive", sql`${t.stock} >= 0`)],
);

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id),
    status: orderStatusEnum("status").notNull().default("recebido"),
    delivery: deliveryEnum("delivery").notNull(),
    payment: paymentEnum("payment").notNull(),
    address: text("address").notNull().default(""),
    notes: text("notes").notNull().default(""),
    subtotalCents: integer("subtotal_cents").notNull(),
    /** Nulo enquanto a loja não informa o frete de uma entrega. */
    shippingCents: integer("shipping_cents"),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [index("orders_user_idx").on(t.userId), index("orders_status_idx").on(t.status)],
);

export const orderItems = pgTable(
  "order_items",
  {
    orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").notNull().references(() => products.id),
    /** Nome e preço no momento da compra. */
    name: text("name").notNull(),
    unitCents: integer("unit_cents").notNull(),
    qty: integer("qty").notNull(),
  },
  (t) => [primaryKey({ columns: [t.orderId, t.productId] }), check("order_items_qty_positive", sql`${t.qty} > 0`)],
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    status: orderStatusEnum("status").notNull(),
    note: text("note").notNull().default(""),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

export const serviceOrders = pgTable(
  "service_orders",
  {
    id: serial("id").primaryKey(),
    /** Código secreto do link de acompanhamento, para consultar sem login. */
    code: text("code").notNull().unique(),
    userId: integer("user_id").notNull().references(() => users.id),
    kind: serviceKindEnum("kind").notNull(),
    status: serviceStatusEnum("status").notNull(),
    equipment: text("equipment").notNull(),
    problem: text("problem").notNull(),
    /** Preenchido quando o atendimento é no endereço do cliente. */
    address: text("address").notNull().default(""),
    diagnosis: text("diagnosis").notNull().default(""),
    quoteCents: integer("quote_cents"),
    createdAt: at("created_at").notNull().defaultNow(),
    updatedAt: at("updated_at").notNull().defaultNow(),
  },
  (t) => [index("service_orders_user_idx").on(t.userId), index("service_orders_status_idx").on(t.status)],
);

export const serviceEvents = pgTable(
  "service_events",
  {
    id: serial("id").primaryKey(),
    serviceOrderId: integer("service_order_id").notNull().references(() => serviceOrders.id, { onDelete: "cascade" }),
    status: serviceStatusEnum("status").notNull(),
    note: text("note").notNull().default(""),
    /** Anotações internas só aparecem no admin. */
    internal: boolean("internal").notNull().default(false),
    createdAt: at("created_at").notNull().defaultNow(),
  },
  (t) => [index("service_events_so_idx").on(t.serviceOrderId)],
);

/** Uma única linha (id = 1) com os dados da loja, editados no admin. */
export const storeSettings = pgTable(
  "store_settings",
  {
    id: integer("id").primaryKey().default(1),
    name: text("name").notNull().default("Cia do Vento"),
    whatsapp: text("whatsapp").notNull().default(""),
    email: text("email").notNull().default(""),
    address: text("address").notNull().default(""),
    hours: text("hours").notNull().default(""),
    pixKey: text("pix_key").notNull().default(""),
  },
  (t) => [check("store_settings_single_row", sql`${t.id} = 1`)],
);

export type User = typeof users.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type ServiceOrder = typeof serviceOrders.$inferSelect;
export type StoreSettings = typeof storeSettings.$inferSelect;
