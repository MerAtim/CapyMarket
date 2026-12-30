import "server-only";
import { cache } from "react";
import { armarLineas } from "./carrito";
import { obtenerCarrito } from "./cookie-carrito";
import { buscarProductos } from "./productos";

// cache: el encabezado y la página comparten una sola consulta por visita.
export const obtenerLineas = cache(async () => {
  const carrito = await obtenerCarrito();
  return armarLineas(carrito, await buscarProductos(Object.keys(carrito).map(Number)));
});
