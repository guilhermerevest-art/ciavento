const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const TZ = "America/Sao_Paulo";
const date = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: TZ });
const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: TZ });

export const formatMoney = (cents: number) => brl.format(cents / 100);
export const formatDate = (value: Date) => date.format(value);
export const formatDateTime = (value: Date) => dateTime.format(value);
export const centsToInput = (cents: number | null | undefined) =>
  cents == null ? "" : (cents / 100).toFixed(2).replace(".", ",");

/** Lê "1.234,56", "1234,5", "1234.56" ou "1.234". Devolve centavos, ou null se não for um valor. */
export function parseMoney(input: string): number | null {
  let text = input.replace(/R\$|\s/g, "");
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(text) || /^\d+(,\d{1,2})?$/.test(text)) {
    text = text.replaceAll(".", "").replace(",", ".");
  } else if (!/^\d+\.\d{1,2}$/.test(text)) {
    return null;
  }
  const cents = Math.round(Number(text) * 100);
  return cents <= 1_000_000_000 ? cents : null;
}

export const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Link do WhatsApp para um telefone brasileiro, ou null se o número não servir. */
export function whatsappUrl(phone: string, message?: string): string | null {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) digits = `55${digits}`;
  if (!/^55\d{10,11}$/.test(digits)) return null;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export const formatCode = (code: string) => `${code.slice(0, 5)}-${code.slice(5)}`;
export const normalizeCode = (input: string) => input.toUpperCase().replace(/[^A-Z0-9]/g, "");
