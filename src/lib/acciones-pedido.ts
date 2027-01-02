"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { guardarCarrito } from "./cookie-carrito";
import { obtenerLineas } from "./lineas-carrito";
import { leerOrigen } from "./origen";
import { crearPedido, esUuid } from "./pedidos";

/** Compra lo que hay en el carrito. Si no se puede, devuelve el motivo. */
export async function comprar(pedidoId: string, totalVisto: number): Promise<string> {
  if (!esUuid(pedidoId) || !Number.isSafeInteger(totalVisto)) {
    return "No pudimos crear el pedido";
  }

  // Qué se compra sale de la cookie y la base, no del formulario.
  const items = (await obtenerLineas())
    .filter((linea) => linea.cantidad > 0)
    .map((linea) => ({ productoId: linea.producto.id, cantidad: linea.cantidad }));

  const origen = leerOrigen((await headers()).get("x-forwarded-for"));
  const resultado =
    items.length > 0 ? await crearPedido(pedidoId, items, totalVisto, origen, null) : "cambio";

  if (resultado === "limite") {
    return "Hay varios pedidos sin pagar desde tu conexión. Pagá uno o probá en una hora.";
  }

  if (resultado === "cambio") {
    refresh(); // Vuelve a dibujar el carrito con los datos actuales.
    return "Cambió el stock o el precio. Revisá el carrito y volvé a confirmar.";
  }

  await guardarCarrito({});
  redirect(`/pedidos/${pedidoId}`);
}
