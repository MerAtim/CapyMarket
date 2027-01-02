"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { guardarCarrito } from "./cookie-carrito";
import { identificarComprador } from "./cookie-comprador";
import { type Entrega, type ErroresEntrega, leerEntrega, revisarEntrega } from "./entrega";
import { obtenerLineas } from "./lineas-carrito";
import { leerOrigen } from "./origen";
import { crearPedido, esUuid } from "./pedidos";

export type EstadoCompra = { mensaje: string; errores: ErroresEntrega; entrega: Entrega };

/** Compra lo que hay en el carrito. Si no se puede, devuelve el motivo y lo que se escribió. */
export async function comprar(
  pedidoId: string,
  totalVisto: number,
  _anterior: EstadoCompra,
  formulario: FormData,
): Promise<EstadoCompra> {
  const entrega = leerEntrega(formulario);
  const fallo = (mensaje: string, errores: ErroresEntrega = {}) => ({ mensaje, errores, entrega });

  if (!esUuid(pedidoId) || !Number.isSafeInteger(totalVisto)) {
    return fallo("No pudimos crear el pedido");
  }

  // El navegador también avisa, pero cualquiera puede llamar a esta función sin el formulario.
  const errores = revisarEntrega(entrega);
  if (Object.keys(errores).length > 0) return fallo("Revisá los datos de entrega", errores);

  // Qué se compra sale de la cookie y la base, no del formulario.
  const items = (await obtenerLineas())
    .filter((linea) => linea.cantidad > 0)
    .map((linea) => ({ productoId: linea.producto.id, cantidad: linea.cantidad }));

  const origen = leerOrigen((await headers()).get("x-forwarded-for"));
  const resultado =
    items.length > 0
      ? await crearPedido(pedidoId, items, totalVisto, {
          origen,
          huella: await identificarComprador(),
          entrega,
        })
      : "cambio";

  if (resultado === "limite") {
    return fallo(
      "Hay varios pedidos sin pagar desde tu conexión. Pagá uno o probá en una hora.",
    );
  }

  if (resultado === "cambio") {
    refresh(); // Vuelve a dibujar el carrito con los datos actuales.
    return fallo("Cambió el stock o el precio. Revisá el carrito y volvé a confirmar.");
  }

  await guardarCarrito({});
  redirect(`/pedidos/${pedidoId}`);
}
