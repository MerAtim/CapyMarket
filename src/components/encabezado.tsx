import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { contarUnidades } from "@/lib/carrito";
import { obtenerCarrito } from "@/lib/cookie-carrito";

async function Unidades() {
  return <> ({contarUnidades(await obtenerCarrito())})</>;
}

export function Encabezado() {
  return (
    <header className="bg-hoja text-white">
      <div className="mx-auto flex max-w-6xl items-end justify-between gap-4 px-4 pt-5 sm:px-6">
        <div className="pb-5">
          <Link href="/" className="text-4xl font-extrabold tracking-tight sm:text-6xl">
            CapyMarket
          </Link>
          <p className="mt-2 text-lg">Fruta, frutos secos y huevos.</p>
          <Link
            href="/carrito"
            className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-white px-4 font-semibold text-hoja"
          >
            Ver carrito
            <Suspense>
              <Unidades />
            </Suspense>
          </Link>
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
  );
}
