import "server-only";
import { MercadoPagoConfig, Order } from "mercadopago";
import { variable } from "./entorno";
import type { Pedido } from "./pedidos";

// Único archivo que habla con la API de Mercado Pago.
function cliente() {
  return new Order(new MercadoPagoConfig({ accessToken: variable("MP_ACCESS_TOKEN") }));
}

const aPesos = (centavos: number) => (centavos / 100).toFixed(2);

export async function crearOrden(pedido: Pedido, email: string) {
  const appUrl = variable("APP_URL");
  const volver = `${appUrl}/pedidos/${pedido.id}/volver`;
  const total = pedido.items.reduce((suma, i) => suma + i.precioCentavos * i.cantidad, 0);

  const orden = await cliente().create({
    body: {
      type: "online",
      processing_mode: "manual",
      external_reference: pedido.id,
      total_amount: aPesos(total),
      expiration_time: "PT30M",
      payer: { email },
      items: pedido.items.map((i) => ({
        title: `${i.nombre} ${i.unidad}`,
        quantity: i.cantidad,
        unit_price: aPesos(i.precioCentavos),
      })),
      config: {
        // Sin efectivo: puede acreditarse cuando la reserva ya venció.
        payment_method: { not_allowed_types: ["ticket"] },
        online: {
          success_url: volver,
          failure_url: volver,
          pending_url: volver,
          // El regreso automático necesita una dirección pública.
          ...(appUrl.startsWith("https://") && { auto_return: "approved" as const }),
        },
      },
    },
    // Si el pedido se repite, Mercado Pago devuelve la misma order.
    requestOptions: { idempotencyKey: pedido.id },
  });

  if (!orden.id || !orden.checkout_url) {
    throw new Error("Mercado Pago no devolvió la order completa");
  }
  return { id: orden.id, checkoutUrl: orden.checkout_url };
}

/** Pide la devolución total. El resultado se confirma con consultarOrden. */
export async function devolverOrden(id: string, pedidoId: string): Promise<void> {
  await cliente().refund({
    id,
    body: {},
    // Siempre la misma clave: si el pedido se repite, el dinero se devuelve una sola vez.
    requestOptions: { idempotencyKey: `devolucion-${pedidoId}` },
  });
}

export async function consultarOrden(id: string) {
  const { status, status_detail } = await cliente().get({ id });
  return { estado: status, detalle: status_detail };
}
