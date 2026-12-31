import { expect, test } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { parseMoney, slugify, whatsappUrl } from "@/lib/format";
import { detectImageMime } from "@/lib/images";
import { safePath } from "@/lib/paths";

test("lê valores em reais", () => {
  const cases: [string, number | null][] = [
    ["1.234,56", 123456], ["R$ 189,9", 18990], ["1234.56", 123456], ["1.234", 123400], ["0", 0],
    ["19,999", null], ["-5", null], ["abc", null], ["", null],
  ];
  for (const [input, cents] of cases) expect(parseMoney(input), input).toBe(cents);
});

test("gera slug e link do WhatsApp", () => {
  expect(slugify("Hélice de Reposição 40 cm!")).toBe("helice-de-reposicao-40-cm");
  expect(whatsappUrl("(11) 98765-4321")).toBe("https://wa.me/5511987654321");
  expect(whatsappUrl("123")).toBeNull();
});

test("volta só para caminhos do próprio site", () => {
  expect(safePath("/finalizar")).toBe("/finalizar");
  for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "", "/\t/evil.com"]) expect(safePath(bad)).toBeNull();
});

test("confere senha e recusa conta sem senha", async () => {
  const hash = await hashPassword("brisa-forte-9");
  expect(await verifyPassword("brisa-forte-9", hash)).toBe(true);
  expect(await verifyPassword("outra", hash)).toBe(false);
  expect(await verifyPassword("outra", null)).toBe(false);
});

test("reconhece imagem pelo conteúdo", () => {
  expect(detectImageMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
  expect(detectImageMime(Buffer.from("<svg onload=alert(1)>"))).toBeNull();
});
