import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password.normalize("NFKC"), salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

const DUMMY = `scrypt$${"00".repeat(16)}$${"00".repeat(64)}`;

/** Com hash nulo faz o mesmo trabalho e recusa, para o tempo de resposta não revelar quais e-mails existem. */
export async function verifyPassword(password: string, hash: string | null | undefined) {
  const [, salt, key] = (hash ?? DUMMY).split("$");
  const expected = Buffer.from(key!, "hex");
  const actual = await derive(password.normalize("NFKC"), Buffer.from(salt!, "hex"), expected.length);
  return timingSafeEqual(actual, expected) && hash != null;
}

export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // sem 0/O, 1/I/L
export const newTrackingCode = () => Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
