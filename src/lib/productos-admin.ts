import "server-only";
import { exigirAdmin } from "./admin";
import { db } from "./db";

const STOCK_MAXIMO = 100_000;

/**
 * Suma o resta unidades sobre el stock del momento y devuelve cómo quedó.
 * Recibe el movimiento y no el total: así no pisa una venta hecha mientras tanto.
 * Devuelve null si el producto no existe o el stock quedaría fuera de rango.
 */
export async function moverStock(id: number, diferencia: number): Promise<number | null> {
  await exigirAdmin();
  const { rows } = await db.query<{ stock: number }>(
    `UPDATE productos SET stock = stock + $2
      WHERE id = $1 AND stock + $2 BETWEEN 0 AND $3
  RETURNING stock`,
    [id, diferencia, STOCK_MAXIMO],
  );
  return rows[0]?.stock ?? null;
}

/** Cambia el precio de acá en adelante. Los pedidos ya hechos guardan el suyo. */
export async function cambiarPrecio(id: number, centavos: number): Promise<boolean> {
  await exigirAdmin();
  const { rowCount } = await db.query(
    "UPDATE productos SET precio_centavos = $2 WHERE id = $1",
    [id, centavos],
  );
  return rowCount === 1;
}
