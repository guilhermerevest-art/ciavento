"use server";

import { requireAdmin } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import {
  connectWhatsapp,
  disconnectWhatsapp,
  readEvolutionEnv,
  whatsappState,
  type EvolutionConfig,
  type WhatsappState,
} from "@/services/whatsapp";

export type WhatsappResult = { state: WhatsappState; error?: undefined } | { error: string };

async function run(work: (config: EvolutionConfig) => Promise<WhatsappState>): Promise<WhatsappResult> {
  await requireAdmin();
  try {
    const config = readEvolutionEnv(process.env);
    if (!config) throw new AppError("O servidor da Evolution ainda não foi configurado.");
    return { state: await work(config) };
  } catch (error) {
    if (error instanceof AppError) return { error: error.message };
    throw error;
  }
}

export const whatsappStateAction = async () => run(whatsappState);
export const connectWhatsappAction = async () => run(connectWhatsapp);
export const disconnectWhatsappAction = async () => run(disconnectWhatsapp);
