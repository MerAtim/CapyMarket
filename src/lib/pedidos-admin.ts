import "server-only";
import { exigirAdmin } from "./admin";
import { db } from "./db";
import type { Entrega } from "./entrega";
import { buscarPedido, type Pedido } from "./pedidos";

// Estas funciones devuelven datos personales: cada una revisa el permiso por su cuenta,
// así una página nueva no puede olvidarse del candado.

export const ESTADOS = {
  pendiente: "Pendiente",
  pagado: "Pagado",
  enviado: "Enviado",
  entregado: "Entregado",
  cancelado: "Cancelado",
  a_devolver: "A devolver",
  devuelto: "Devuelto",
} as const;
export type Estado = keyof typeof ESTADOS;

/** Los únicos cambios que se hacen a mano: de a un paso y siempre para adelante. */
const SIGUIENTE = { pagado: "enviado", enviado: "entregado" } as const;
type ConSiguiente = keyof typeof SIGUIENTE;

export function tieneSiguiente(estado: unknown): estado is ConSiguiente {
  return typeof estado === "string" && Object.hasOwn(SIGUIENTE, estado);
}

export function siguienteDe(estado: string): Estado | null {
  return tieneSiguiente(estado) ? SIGUIENTE[estado] : null;
}

export const POR_PAGINA = 20;

export function esEstado(valor: unknown): valor is Estado {
  return typeof valor === "string" && Object.hasOwn(ESTADOS, valor);
}

export type Resumen = {
  id: string;
  estado: Estado;
  creado: Date;
  nombre: string | null;
  totalCentavos: number;
};

/** Una página de pedidos, del más nuevo al más viejo. Si la página no existe, da la última. */
export async function listarPedidos(estado: Estado | null, pagina: number) {
  await exigirAdmin();

  const conteo = await db.query<{ n: number }>(
    "SELECT count(*)::int AS n FROM pedidos WHERE $1::text IS NULL OR estado = $1",
    [estado],
  );
  const cantidad = conteo.rows[0].n;
  const paginas = Math.max(1, Math.ceil(cantidad / POR_PAGINA));
  const actual = Math.min(Math.max(1, pagina), paginas);

  const { rows } = await db.query<Resumen>(
    `SELECT pe.id, pe.estado, pe.creado, pe.nombre,
            coalesce(sum(i.precio_centavos * i.cantidad), 0)::int AS "totalCentavos"
       FROM pedidos pe
       LEFT JOIN items_pedido i ON i.pedido_id = pe.id
      WHERE $1::text IS NULL OR pe.estado = $1
      GROUP BY pe.id
      ORDER BY pe.creado DESC, pe.id
      LIMIT $2 OFFSET $3`,
    [estado, POR_PAGINA, (actual - 1) * POR_PAGINA],
  );
  return { pedidos: rows, cantidad, pagina: actual, paginas };
}

type Detalle = Pedido & { creado: Date; entrega: Entrega | null };

/** Un pedido con sus datos de entrega. La entrega es null si ya se borró o nunca se cargó. */
export async function buscarDetalle(id: string): Promise<Detalle | null> {
  await exigirAdmin();

  const pedido = await buscarPedido(id);
  if (!pedido) return null;
  const { rows } = await db.query(
    "SELECT creado, nombre, telefono, direccion FROM pedidos WHERE id = $1",
    [id],
  );
  const { creado, nombre, telefono, direccion } = rows[0];
  return { ...pedido, creado, entrega: nombre ? { nombre, telefono, direccion } : null };
}

/**
 * Pasa el pedido al estado siguiente. Devuelve false si ya no estaba en "desde".
 * Controla y cambia en un solo paso: con dos clics a la vez, avanza una sola vez.
 */
export async function avanzarPedido(id: string, desde: ConSiguiente): Promise<boolean> {
  await exigirAdmin();
  const { rowCount } = await db.query(
    "UPDATE pedidos SET estado = $3 WHERE id = $1 AND estado = $2",
    [id, desde, SIGUIENTE[desde]],
  );
  return rowCount === 1;
}
