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

const COLUMNAS = `id, nombre, unidad, precio_centavos AS "precioCentavos", stock, imagen`;

export async function listarProductos(): Promise<Producto[]> {
  const { rows } = await db.query<Producto>(
    `SELECT ${COLUMNAS} FROM productos ORDER BY nombre`,
  );
  return rows;
}

export async function buscarProductos(ids: number[]): Promise<Producto[]> {
  if (ids.length === 0) return [];
  // $1 viaja separado del SQL: así se evita la inyección SQL.
  const { rows } = await db.query<Producto>(
    `SELECT ${COLUMNAS} FROM productos WHERE id = ANY($1::int[]) ORDER BY nombre`,
    [ids],
  );
  return rows;
}
