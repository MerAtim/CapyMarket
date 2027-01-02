"use server"; // Cada función exportada se puede llamar desde afuera, como un endpoint.

import { refresh } from "next/cache";
import { esUuid } from "./pedidos";
import { avanzarPedido, tieneSiguiente } from "./pedidos-admin";

/** Pasa el pedido al estado siguiente. Devuelve un mensaje si no se pudo. */
export async function avanzar(id: string, desde: string): Promise<string> {
  if (!esUuid(id) || !tieneSiguiente(desde)) return "No pudimos actualizar el pedido";

  const avanzo = await avanzarPedido(id, desde); // Revisa el permiso.
  refresh(); // Muestra el estado real, haya cambiado acá o en otra pestaña.
  return avanzo ? "" : "El pedido ya había cambiado. Revisá el estado actual.";
}
