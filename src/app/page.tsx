import Image from "next/image";
import { connection } from "next/server";
import { Suspense } from "react";
import { TarjetaProducto } from "@/components/tarjeta-producto";
import { listarProductos } from "@/lib/productos";

const grilla =
  "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6";

// Server Component: corre en el servidor y consulta la base directamente.
async function Catalogo() {
  await connection(); // El stock cambia: consultar en cada visita, no en el build.
  const productos = await listarProductos();

  if (productos.length === 0) return <p>Todavía no hay productos cargados.</p>;

  return (
    <ul className={grilla}>
      {productos.map((producto) => (
        <TarjetaProducto key={producto.id} producto={producto} />
      ))}
    </ul>
  );
}

function CatalogoCargando() {
  return (
    <div role="status" className={grilla}>
      <span className="sr-only">Cargando productos</span>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="aspect-square rounded-lg bg-borde" />
      ))}
    </div>
  );
}

export default function Inicio() {
  return (
    <>
      <header className="bg-hoja text-white">
        <div className="mx-auto flex max-w-6xl items-end justify-between gap-4 px-4 pt-6 sm:px-6">
          <div className="pb-6">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">
              CapyMarket
            </h1>
            <p className="mt-2 text-lg">Fruta, frutos secos y huevos.</p>
          </div>
          <Image
            src="/logo.png"
            alt="Carpincho con una canasta de frutas"
            width={480}
            height={570}
            preload
            className="h-32 w-auto sm:h-48"
          />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Suspense fallback={<CatalogoCargando />}>
          <Catalogo />
        </Suspense>
      </main>
    </>
  );
}
