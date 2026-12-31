// Produtos de EXEMPLO para desenvolvimento. Não rode no banco da loja.
import { count } from "drizzle-orm";
import { getDb, products } from "../src/db";
import { slugify } from "../src/lib/format";

const demo = [
  ["Ventilador de mesa 40 cm (exemplo)", "Mesa", "127 V", 40, 18990, 12],
  ["Ventilador de coluna 50 cm (exemplo)", "Coluna", "220 V", 50, 28990, 6],
  ["Ventilador de teto 3 pás (exemplo)", "Teto", "Bivolt", 110, 34990, 4],
  ["Ventilador de parede 60 cm (exemplo)", "Parede", "Bivolt", 60, 31990, 0],
  ["Hélice de reposição 40 cm (exemplo)", "Peças", "", 40, 3490, 30],
] as const;

async function main() {
  const db = getDb();
  const [row] = await db.select({ n: count() }).from(products);
  if (row!.n > 0) throw new Error("O banco já tem produtos. Nada foi criado.");
  await db.insert(products).values(
    demo.map(([name, category, voltage, diameterCm, priceCents, stock]) => ({
      name, category, voltage, diameterCm, priceCents, stock,
      slug: slugify(name),
      description: "Produto de exemplo. Edite ou apague no admin.",
    })),
  );
  console.log(`${demo.length} produtos de exemplo criados.`);
  process.exit(0);
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
