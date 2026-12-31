"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="wrap narrow page">
      <h1>Não conseguimos carregar esta página</h1>
      <p>Tente de novo em alguns instantes. Se continuar, fale com a loja.</p>
      <p><button className="button" onClick={reset}>Tentar de novo</button></p>
    </main>
  );
}
