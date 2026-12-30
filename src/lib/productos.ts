import "server-only";
import { db } from "./db";

export type Producto = {
  id: number;
  nombre: string;
  unidad: string;
  precioCentavos: number;
  stock: number;
  imagen: string;
};

export async function listarProductos(): Promise<Producto[]> {
  const { rows } = await db.query<Producto>(
    `SELECT id, nombre, unidad, precio_centavos AS "precioCentavos", stock, imagen
       FROM productos
      ORDER BY nombre`,
  );
  return rows;
}
