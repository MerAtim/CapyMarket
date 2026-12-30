import Link from "next/link";

export default function NoEncontrada() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold">No encontramos esta página</h1>
      <Link href="/" className="mt-4 inline-block font-semibold text-hoja underline">
        Volver a la tienda
      </Link>
    </main>
  );
}
