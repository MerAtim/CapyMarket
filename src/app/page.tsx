import { connection } from "next/server";
import { Suspense } from "react";
import { TarjetaProducto } from "@/components/tarjeta-producto";
import { liberarVencidos } from "@/lib/pagos";
import { listarProductos } from "@/lib/productos";

const grilla =
  "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6";

// Server Component: corre en el servidor y consulta la base directamente.
async function Catalogo() {
  await connection(); // El stock cambia: consultar en cada visita, no en el build.
  await liberarVencidos(); // Devuelve el stock de los pedidos que nadie pagó.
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
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="sr-only">Productos</h1>
      <Suspense fallback={<CatalogoCargando />}>
        <Catalogo />
      </Suspense>
    </main>
  );
}
