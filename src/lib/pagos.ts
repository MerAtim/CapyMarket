import "server-only";
import { db } from "./db";
import { consultarOrden, crearOrden } from "./mercadopago";
import { buscarPedido } from "./pedidos";

/** Devuelve la dirección para pagar, o null si el pedido ya no se puede pagar. */
export async function iniciarPago(pedidoId: string, email: string): Promise<string | null> {
  const pedido = await buscarPedido(pedidoId);
  if (pedido?.estado !== "pendiente") return null;
  if (pedido.checkoutUrl) return pedido.checkoutUrl; // Una sola order por pedido.

  const orden = await crearOrden(pedido, email);
  await db.query("UPDATE pedidos SET orden_mp = $2, checkout_url = $3 WHERE id = $1", [
    pedidoId,
    orden.id,
    orden.checkoutUrl,
  ]);
  return orden.checkoutUrl;
}

/**
 * Le pregunta a Mercado Pago cómo está la order y actualiza el pedido.
 * La usan el webhook y el regreso del comprador. Repetirla no cambia nada.
 */
export async function verificarOrden(ordenId: string): Promise<void> {
  const { rows } = await db.query<{ id: string }>(
    "SELECT id FROM pedidos WHERE orden_mp = $1",
    [ordenId],
  );
  if (rows.length === 0) return; // No es una order nuestra.

  const { estado, detalle } = await consultarOrden(ordenId);

  // "processed" solo no alcanza: también lo tienen los pagos devueltos.
  if (estado === "processed" && detalle === "accredited") {
    await db.query(
      `UPDATE pedidos
          SET estado = CASE estado WHEN 'pendiente' THEN 'pagado' ELSE 'a_devolver' END,
              origen = NULL
        WHERE orden_mp = $1 AND estado IN ('pendiente', 'cancelado')`,
      [ordenId],
    );
  } else if (detalle === "refunded") {
    // Solo cierra lo que estaba por devolverse, se haya hecho desde el panel o en Mercado Pago.
    await db.query(
      "UPDATE pedidos SET estado = 'devuelto' WHERE orden_mp = $1 AND estado = 'a_devolver'",
      [ordenId],
    );
  } else if (estado === "canceled") {
    await cancelarPedido(rows[0].id);
  }
}

/** Cancela un pedido pendiente y devuelve su stock: todo o nada. */
export async function cancelarPedido(id: string): Promise<void> {
  const cliente = await db.connect();
  try {
    await cliente.query("BEGIN");
    const { rowCount } = await cliente.query(
      "UPDATE pedidos SET estado = 'cancelado', origen = NULL WHERE id = $1 AND estado = 'pendiente'",
      [id],
    );
    // Si ya estaba pagado o cancelado, el stock no se toca.
    if (rowCount === 1) {
      const { rows } = await cliente.query<{ productoId: number; cantidad: number }>(
        `SELECT producto_id AS "productoId", cantidad
           FROM items_pedido WHERE pedido_id = $1 ORDER BY producto_id`,
        [id],
      );
      for (const { productoId, cantidad } of rows) {
        await cliente.query("UPDATE productos SET stock = stock + $2 WHERE id = $1", [
          productoId,
          cantidad,
        ]);
      }
    }
    await cliente.query("COMMIT");
  } catch (error) {
    await cliente.query("ROLLBACK");
    throw error;
  } finally {
    cliente.release();
  }
}

/** Libera el stock de los pedidos que llevan más de una hora sin pagarse. */
export async function liberarVencidos(): Promise<void> {
  const { rows } = await db.query<{ id: string }>(
    `SELECT id FROM pedidos
      WHERE estado = 'pendiente' AND creado < now() - interval '1 hour'`,
  );
  for (const { id } of rows) await cancelarPedido(id);
}
