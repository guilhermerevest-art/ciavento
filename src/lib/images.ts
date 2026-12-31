import { AppError } from "./errors";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/** Confere o conteúdo do arquivo, sem confiar no tipo que o navegador informou. */
export function detectImageMime(data: Buffer): string | null {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function readImage(file: File) {
  if (file.size > MAX_IMAGE_BYTES) throw new AppError("A foto passa de 2 MB. Envie uma versão menor.");
  const data = Buffer.from(await file.arrayBuffer());
  const mime = detectImageMime(data);
  if (!mime) throw new AppError("A foto precisa ser JPG, PNG ou WebP.");
  return { data, mime };
}
