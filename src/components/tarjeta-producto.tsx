import Image from "next/image";
import type { Producto } from "@/lib/productos";
import { formatearPrecio } from "@/lib/precio";
import { BotonAgregar } from "./boton-agregar";

export function TarjetaProducto({ producto }: { producto: Producto }) {
  const agotado = producto.stock === 0;

  return (
    <li className={`flex flex-col ${agotado ? "opacity-60" : ""}`}>
      <Image
        src={producto.imagen}
        alt=""
        width={400}
        height={400}
        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
        className="aspect-square w-full rounded-lg object-cover"
      />
      <h2 className="mt-3 text-lg font-semibold">{producto.nombre}</h2>
      <p className="text-suave">{producto.unidad}</p>
      <p className="mt-1 text-xl font-bold tabular-nums">
        {formatearPrecio(producto.precioCentavos)}
      </p>
      {agotado && <p className="font-semibold">Sin stock</p>}
      {!agotado && producto.stock <= 20 && (
        <p className="font-semibold text-hoja">Quedan {producto.stock}</p>
      )}
      {!agotado && <BotonAgregar id={producto.id} nombre={producto.nombre} />}
    </li>
  );
}
