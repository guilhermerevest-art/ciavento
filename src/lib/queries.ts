import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { getDb, orderEvents, orderItems, products, serviceEvents } from "@/db";

export type OrderItem = typeof orderItems.$inferSelect;
export type ServiceEvent = typeof serviceEvents.$inferSelect;

export const listCategories = async () =>
  (await getDb().selectDistinct({ category: products.category }).from(products).where(eq(products.active, true)).orderBy(asc(products.category)))
    .map((row) => row.category);

export async function orderDetails(orderId: number) {
  const db = getDb();
  const [items, events] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(asc(orderItems.name)),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, orderId)).orderBy(desc(orderEvents.id)),
  ]);
  return { items, events };
}

/** Eventos que o cliente pode ver. As notas internas ficam de fora já na consulta. */
export const publicServiceEvents = (serviceOrderId: number) =>
  getDb()
    .select()
    .from(serviceEvents)
    .where(and(eq(serviceEvents.serviceOrderId, serviceOrderId), eq(serviceEvents.internal, false)))
    .orderBy(desc(serviceEvents.id));

export const allServiceEvents = (serviceOrderId: number) =>
  getDb().select().from(serviceEvents).where(eq(serviceEvents.serviceOrderId, serviceOrderId)).orderBy(desc(serviceEvents.id));
