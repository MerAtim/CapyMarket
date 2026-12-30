import "server-only";
import { db } from "./db";

export type ItemAComprar = { productoId: number; cantidad: number };

export type ItemPedido = {
  nombre: string;
  unidad: string;
  cantidad: number;
  precioCentavos: number;
};

export type Pedido = {
  id: string;
  estado: string;
  ordenMp: string | null;
  checkoutUrl: string | null;
  items: ItemPedido[];
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function esUuid(valor: unknown): valor is string {
  return typeof valor === "string" && UUID.test(valor);
}

/**
 * Descuenta el stock y crea el pedido: todo o nada.
 * "cambio" significa que el stock o el precio ya no son los que vio la persona.
 */
export async function crearPedido(
  id: string,
  items: ItemAComprar[],
  totalVisto: number,
): Promise<"creado" | "cambio"> {
  const cliente = await db.connect(); // La transacción necesita una sola conexión.
  try {
    await cliente.query("BEGIN");

    // El id viene del formulario. Un doble clic manda el mismo id y no compra dos veces.
    const nuevo = await cliente.query(
      "INSERT INTO pedidos (id) VALUES ($1) ON CONFLICT (id) DO NOTHING",
      [id],
    );
    if (nuevo.rowCount === 0) {
      await cliente.query("ROLLBACK");
      return "creado";
    }

    let total = 0;
    // Siempre en el mismo orden, para que dos compras no se bloqueen entre sí.
    const ordenados = [...items].sort((a, b) => a.productoId - b.productoId);
    for (const { productoId, cantidad } of ordenados) {
      // Controla y descuenta en un solo paso. Sin stock, no devuelve filas.
      const { rows } = await cliente.query<{ precioCentavos: number }>(
        `UPDATE productos
            SET stock = stock - $2
          WHERE id = $1 AND stock >= $2
      RETURNING precio_centavos AS "precioCentavos"`,
        [productoId, cantidad],
      );
      if (rows.length === 0) {
        await cliente.query("ROLLBACK");
        return "cambio";
      }

      const { precioCentavos } = rows[0];
      total += precioCentavos * cantidad;
      await cliente.query(
        `INSERT INTO items_pedido (pedido_id, producto_id, cantidad, precio_centavos)
         VALUES ($1, $2, $3, $4)`,
        [id, productoId, cantidad, precioCentavos],
      );
    }

    if (total !== totalVisto) {
      await cliente.query("ROLLBACK");
      return "cambio";
    }

    await cliente.query("COMMIT");
    return "creado";
  } catch (error) {
    await cliente.query("ROLLBACK");
    throw error;
  } finally {
    cliente.release();
  }
}

export async function buscarPedido(id: string): Promise<Pedido | null> {
  const { rows } = await db.query<ItemPedido & Omit<Pedido, "id" | "items">>(
    `SELECT pe.estado, pe.orden_mp AS "ordenMp", pe.checkout_url AS "checkoutUrl",
            pr.nombre, pr.unidad, i.cantidad,
            i.precio_centavos AS "precioCentavos"
       FROM pedidos pe
       JOIN items_pedido i ON i.pedido_id = pe.id
       JOIN productos pr   ON pr.id = i.producto_id
      WHERE pe.id = $1
      ORDER BY pr.nombre`,
    [id],
  );
  if (rows.length === 0) return null;
  const { estado, ordenMp, checkoutUrl } = rows[0];
  return { id, estado, ordenMp, checkoutUrl, items: rows };
}
