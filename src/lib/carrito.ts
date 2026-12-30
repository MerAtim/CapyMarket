// Reglas del carrito: funciones puras, sin cookies ni base, fáciles de testear.
// Guarda solo id y cantidad. El precio sale siempre de la base.
export type Carrito = Record<number, number>;

const ID_MAXIMO = 2_147_483_647; // Tope de INTEGER en PostgreSQL.

export function esIdValido(id: unknown): id is number {
  return Number.isInteger(id) && Number(id) > 0 && Number(id) <= ID_MAXIMO;
}

/** La cookie la puede editar cualquiera: descarta todo lo que no sea válido. */
export function leerCarrito(texto: string | undefined): Carrito {
  let datos: unknown;
  try {
    datos = JSON.parse(texto ?? "{}");
  } catch {
    return {};
  }
  if (typeof datos !== "object" || datos === null || Array.isArray(datos)) return {};

  const carrito: Carrito = {};
  for (const [clave, cantidad] of Object.entries(datos)) {
    const id = Number(clave);
    if (esIdValido(id) && Number.isSafeInteger(cantidad) && cantidad > 0) {
      carrito[id] = cantidad;
    }
  }
  return carrito;
}

/** Devuelve un carrito nuevo, con la cantidad entre 0 y el stock. Con 0 lo quita. */
export function ponerCantidad(
  carrito: Carrito,
  id: number,
  cantidad: number,
  stock: number,
): Carrito {
  const nuevo = { ...carrito };
  const final = Math.min(cantidad, stock);
  if (final > 0) nuevo[id] = final;
  else delete nuevo[id];
  return nuevo;
}

export function contarUnidades(carrito: Carrito): number {
  return Object.values(carrito).reduce((total, cantidad) => total + cantidad, 0);
}
