import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap narrow page">
      <h1>Página não encontrada</h1>
      <p>O endereço pode ter mudado ou o item saiu do ar.</p>
      <p><Link href="/" className="button">Ir para o início</Link></p>
    </main>
  );
}
