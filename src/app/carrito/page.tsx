import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { quitarDelCarrito, sumarAlCarrito } from "@/lib/acciones-carrito";
import { obtenerCarrito } from "@/lib/cookie-carrito";
import { formatearPrecio } from "@/lib/precio";
import { buscarProductos, type Producto } from "@/lib/productos";

export const metadata: Metadata = { title: "Tu carrito | CapyMarket" };

const botonCantidad =
  "size-11 rounded-lg border border-suave text-xl font-semibold disabled:opacity-40";

function Renglon({ producto, pedida }: { producto: Producto; pedida: number }) {
  const { id, nombre, stock } = producto;
  const cantidad = Math.min(pedida, stock);

  // Acción propia del renglón: descarta el mensaje, porque un form espera void.
  async function cambiar(unidades: 1 | -1) {
    "use server";
    await sumarAlCarrito(id, unidades);
  }

  return (
    <li className="flex gap-4 border-b border-borde py-5">
      <Image
        src={producto.imagen}
        alt=""
        width={96}
        height={96}
        className="size-24 rounded-lg object-cover"
      />
      <div className="grow">
        <div className="flex justify-between gap-4">
          <h2 className="text-lg font-semibold">{nombre}</h2>
          <p className="font-bold tabular-nums">
            {formatearPrecio(producto.precioCentavos * cantidad)}
          </p>
        </div>
        <p className="text-suave">
          {formatearPrecio(producto.precioCentavos)} {producto.unidad}
        </p>
        {pedida > stock && (
          <p className="font-semibold">
            {stock === 0 ? "Se quedó sin stock" : `Solo quedan ${stock}`}
          </p>
        )}
        <div className="mt-3 flex items-center gap-3">
          {stock > 0 && (
            <>
              <form action={cambiar.bind(null, -1)}>
                <button className={botonCantidad} aria-label={`Restar uno: ${nombre}`}>
                  −
                </button>
              </form>
              <span className="min-w-6 text-center tabular-nums">{cantidad}</span>
              <form action={cambiar.bind(null, 1)}>
                <button
                  className={botonCantidad}
                  disabled={cantidad >= stock}
                  aria-label={`Sumar uno: ${nombre}`}
                >
                  +
                </button>
              </form>
            </>
          )}
          <form action={quitarDelCarrito.bind(null, id)} className="ml-auto">
            <button className="min-h-11 px-2 underline" aria-label={`Quitar ${nombre}`}>
              Quitar
            </button>
          </form>
        </div>
      </div>
    </li>
  );
}

async function Contenido() {
  const carrito = await obtenerCarrito();
  const productos = await buscarProductos(Object.keys(carrito).map(Number));

  if (productos.length === 0) {
    return (
      <p className="mt-4">
        Está vacío.{" "}
        <Link href="/" className="font-semibold text-hoja underline">
          Ver productos
        </Link>
      </p>
    );
  }

  const total = productos.reduce(
    (suma, p) => suma + p.precioCentavos * Math.min(carrito[p.id], p.stock),
    0,
  );

  return (
    <>
      <ul className="mt-2">
        {productos.map((p) => (
          <Renglon key={p.id} producto={p} pedida={carrito[p.id]} />
        ))}
      </ul>
      <p className="mt-6 flex justify-between text-2xl font-bold">
        <span>Total</span>
        <span className="tabular-nums">{formatearPrecio(total)}</span>
      </p>
    </>
  );
}

export default function PaginaCarrito() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-bold">Tu carrito</h1>
      <Suspense fallback={<p className="mt-4">Cargando…</p>}>
        <Contenido />
      </Suspense>
    </main>
  );
}
