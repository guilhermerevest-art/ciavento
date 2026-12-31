import "server-only";
import { cache } from "react";
import { getDb, storeSettings, type StoreSettings } from "@/db";

export const getStore = cache(async (): Promise<StoreSettings> => {
  const [row] = await getDb().select().from(storeSettings);
  return row ?? { id: 1, name: "Cia do Vento", whatsapp: "", email: "", address: "", hours: "", pixKey: "" };
});

export const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
