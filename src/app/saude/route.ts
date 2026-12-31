import { sql } from "drizzle-orm";
import { getDb } from "@/db";

/** Para o servidor ou o monitoramento saber se o site e o banco estão de pé. */
export async function GET() {
  try {
    await getDb().execute(sql`select 1`);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
