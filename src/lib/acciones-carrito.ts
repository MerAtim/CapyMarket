"use server"; // Cada función exportada se puede llamar desde afuera, como un endpoint.

import { esIdValido, MAXIMO_POR_PRODUCTO, ponerCantidad, topeDe } from "./carrito";
import { guardarCarrito, obtenerCarrito } from "./cookie-carrito";
import { buscarProductos } from "./productos";

/** Suma (o resta) unidades y devuelve un mensaje para mostrar. */
export async function sumarAlCarrito(id: number, unidades: 1 | -1): Promise<string> {
  // Los tipos de TypeScript no existen al ejecutar: hay que validar igual.
  if (!esIdValido(id) || (unidades !== 1 && unidades !== -1)) {
    return "No pudimos actualizar el carrito";
  }

  const [producto] = await buscarProductos([id]);
  if (!producto) return "Ese producto ya no está disponible";

  const carrito = await obtenerCarrito();
  // Si el stock bajó desde la última visita, partimos de lo que hay.
  const actual = Math.min(carrito[id] ?? 0, topeDe(producto.stock));
  const pedida = actual + unidades;
  await guardarCarrito(ponerCantidad(carrito, id, pedida, producto.stock));

  if (pedida > producto.stock) return "No hay más stock";
  if (pedida > MAXIMO_POR_PRODUCTO) return `Podés llevar hasta ${MAXIMO_POR_PRODUCTO}`;
  return unidades === 1 ? "Agregado" : "";
}

export async function quitarDelCarrito(id: number): Promise<void> {
  if (!esIdValido(id)) return;
  await guardarCarrito(ponerCantidad(await obtenerCarrito(), id, 0, 0));
}
