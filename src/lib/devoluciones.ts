import "server-only";
import { exigirAdmin } from "./admin";
import { db } from "./db";
import { consultarOrden, devolverOrden } from "./mercadopago";
import { verificarOrden } from "./pagos";
import { buscarPedido } from "./pedidos";

/** Cuántos pedidos esperan que se devuelva el dinero. */
export async function contarADevolver(): Promise<number> {
  await exigirAdmin();
  const { rows } = await db.query<{ n: number }>(
    "SELECT count(*)::int AS n FROM pedidos WHERE estado = 'a_devolver'",
  );
  return rows[0].n;
}

/**
 * Devuelve el dinero de un pedido "a_devolver". Da true cuando Mercado Pago lo confirma.
 * Si algo se corta en el medio, el pedido sigue "a_devolver" y repetirla es seguro.
 */
export async function devolverPago(pedidoId: string): Promise<boolean> {
  await exigirAdmin();
  const pedido = await buscarPedido(pedidoId);
  if (pedido?.estado !== "a_devolver" || !pedido.ordenMp) return false;

  // Primero preguntar: puede que ya se haya devuelto en un intento anterior.
  const { estado, detalle } = await consultarOrden(pedido.ordenMp);
  if (estado === "processed" && detalle === "accredited") {
    try {
      await devolverOrden(pedido.ordenMp, pedidoId);
    } catch (error) {
      // Un corte no dice si el dinero salió o no. Lo define la consulta que sigue.
      console.error("Mercado Pago no confirmó la devolución", error);
    }
  }

  await verificarOrden(pedido.ordenMp);
  return (await buscarPedido(pedidoId))?.estado === "devuelto";
}
