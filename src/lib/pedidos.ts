import "server-only";
import { db } from "./db";
import { DIAS_DE_DATOS, type Entrega } from "./entrega";

export type ItemAComprar = { productoId: number; cantidad: number };

/** Quién compra: su conexión, la huella de su token y adónde llevarle el pedido. */
export type Comprador = { origen: string; huella: string; entrega: Entrega };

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

/** Pedidos sin pagar que puede tener a la vez una misma conexión. */
export const MAXIMO_PENDIENTES = 5;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function esUuid(valor: unknown): valor is string {
  return typeof valor === "string" && UUID.test(valor);
}

/**
 * Descuenta el stock y crea el pedido: todo o nada.
 * "cambio" significa que el stock o el precio ya no son los que vio la persona.
 * "limite" significa que ese origen ya tiene demasiados pedidos sin pagar.
 */
export async function crearPedido(
  id: string,
  items: ItemAComprar[],
  totalVisto: number,
  { origen, huella, entrega }: Comprador,
): Promise<"creado" | "cambio" | "limite"> {
  const cliente = await db.connect(); // La transacción necesita una sola conexión.
  try {
    await cliente.query("BEGIN");
    // Los pedidos de un mismo origen pasan de a uno: si no, varios a la vez evitan el límite.
    await cliente.query("SELECT pg_advisory_xact_lock(hashtext($1))", [origen]);

    // El id viene del formulario. Un doble clic manda el mismo id y no compra dos veces.
    const nuevo = await cliente.query(
      `INSERT INTO pedidos (id, origen, comprador, nombre, telefono, direccion)
       VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING`,
      [id, origen, huella, entrega.nombre, entrega.telefono, entrega.direccion],
    );
    if (nuevo.rowCount === 0) {
      await cliente.query("ROLLBACK");
      return "creado";
    }

    const pendientes = await cliente.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM pedidos
        WHERE estado = 'pendiente' AND origen = $1 AND creado > now() - interval '1 hour'`,
      [origen],
    );
    if (pendientes.rows[0].n > MAXIMO_PENDIENTES) { // Ya cuenta el que acabamos de insertar.
      await cliente.query("ROLLBACK");
      return "limite";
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

/** No devuelve los datos de entrega: la página del pedido la ve quien tenga el link. */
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

/** Devuelve los datos de entrega solo si la huella es la de quien hizo el pedido. */
export async function buscarEntrega(id: string, huella: string | null): Promise<Entrega | null> {
  if (!huella) return null;
  const { rows } = await db.query<Entrega>(
    `SELECT nombre, telefono, direccion FROM pedidos
      WHERE id = $1 AND comprador = $2 AND nombre IS NOT NULL`,
    [id, huella],
  );
  return rows[0] ?? null;
}

/** Borra los datos personales de los pedidos viejos. La venta queda: qué, cuánto y cuándo. */
export async function borrarDatosVencidos(): Promise<number> {
  const { rowCount } = await db.query(
    `UPDATE pedidos
        SET nombre = NULL, telefono = NULL, direccion = NULL, comprador = NULL, origen = NULL
      WHERE creado < now() - make_interval(days => $1)
        AND num_nonnulls(nombre, comprador, origen) > 0`,
    [DIAS_DE_DATOS],
  );
  return rowCount ?? 0;
}
