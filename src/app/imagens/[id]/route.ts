import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, images } from "@/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = z.uuid().safeParse((await params).id);
  const [image] = id.success ? await getDb().select().from(images).where(eq(images.id, id.data)) : [];
  if (!image) return new Response("Não encontrada", { status: 404 });
  return new Response(new Uint8Array(image.data), {
    // Trocar a foto cria outro id, então o conteúdo deste endereço nunca muda.
    headers: { "Content-Type": image.mime, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
