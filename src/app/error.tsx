"use client"; // Next exige que las pantallas de error corran en el navegador.

export default function ErrorDeCarga() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold">No pudimos cargar los productos</h1>
      <p className="mt-2">Probá de nuevo en unos minutos.</p>
      <button
        onClick={() => window.location.reload()}
        className="mt-6 rounded-lg bg-hoja px-5 py-3 font-semibold text-white"
      >
        Reintentar
      </button>
    </main>
  );
}
