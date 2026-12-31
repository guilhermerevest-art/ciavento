/** Aceita só caminhos internos, para o parâmetro "voltar" não levar a outro site. */
export function safePath(value: unknown): string | null {
  if (typeof value !== "string" || !/^\/(?![/\\])[\w\-./?=&%]*$/.test(value)) return null;
  return value;
}
