"use server"; // Cada función exportada se puede llamar desde afuera, como un endpoint.

import { refresh } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { esIdValido } from "./carrito";
import { devolverPago } from "./devoluciones";
import { esUuid } from "./pedidos";
import { avanzarPedido, tieneSiguiente } from "./pedidos-admin";
import { formatearPrecio, leerPrecio } from "./precio";
import { cambiarPrecio, moverStock } from "./productos-admin";

/** Pasa el pedido al estado siguiente. Devuelve un mensaje si no se pudo. */
export async function avanzar(id: string, desde: string): Promise<string> {
  if (!esUuid(id) || !tieneSiguiente(desde)) return "No pudimos actualizar el pedido";

  const avanzo = await avanzarPedido(id, desde); // Revisa el permiso.
  refresh(); // Muestra el estado real, haya cambiado acá o en otra pestaña.
  return avanzo ? "" : "El pedido ya había cambiado. Revisá el estado actual.";
}

/** Devuelve el dinero de un pago que llegó tarde. Devuelve un mensaje si no se confirmó. */
export async function devolver(id: string): Promise<string> {
  if (!esUuid(id)) return "No pudimos devolver el dinero";

  let devuelto = false;
  try {
    devuelto = await devolverPago(id); // Revisa el permiso.
  } catch (error) {
    unstable_rethrow(error); // La redirección de quien no tiene permiso viaja como error.
    console.error("No se pudo consultar la devolución", error);
  }
  refresh();
  return devuelto
    ? ""
    : "Mercado Pago todavía no confirmó la devolución. Probá de nuevo en unos minutos: el dinero no se devuelve dos veces.";
}

export type EstadoEdicion = { mensaje: string; fallo: boolean; escrito: string };

function leerValor(formulario: FormData): string {
  const valor = formulario.get("valor");
  return typeof valor === "string" ? valor.trim() : "";
}

/** Suma o resta unidades: "5" agrega cinco y "-3" quita tres. */
export async function editarStock(
  id: number,
  _anterior: EstadoEdicion,
  formulario: FormData,
): Promise<EstadoEdicion> {
  const escrito = leerValor(formulario);
  const fallo = (mensaje: string) => ({ mensaje, fallo: true, escrito });

  const diferencia = /^[+-]?\d{1,5}$/.test(escrito) ? Number(escrito) : 0;
  if (!esIdValido(id) || diferencia === 0) return fallo("Escribí un número entero, como 5 o -3");

  const stock = await moverStock(id, diferencia); // Revisa el permiso.
  refresh();
  if (stock === null) return fallo("No se puede: el stock quedaría en negativo o demasiado alto");
  return { mensaje: `Listo: quedaron ${stock}`, fallo: false, escrito: "" };
}

export async function editarPrecio(
  id: number,
  _anterior: EstadoEdicion,
  formulario: FormData,
): Promise<EstadoEdicion> {
  const escrito = leerValor(formulario);
  const fallo = (mensaje: string) => ({ mensaje, fallo: true, escrito });

  const centavos = leerPrecio(escrito);
  if (centavos === null) return fallo("Escribí un precio como 1.500 o 1500,50, hasta 100.000");

  const cambio = esIdValido(id) && (await cambiarPrecio(id, centavos)); // Revisa el permiso.
  refresh();
  if (!cambio) return fallo("Ese producto no existe");
  return { mensaje: `Listo: ${formatearPrecio(centavos)}`, fallo: false, escrito: "" };
}
