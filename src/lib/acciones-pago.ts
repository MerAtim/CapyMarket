"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { iniciarPago } from "./pagos";
import { esUuid } from "./pedidos";

export async function pagar(
  pedidoId: string,
  _mensajeAnterior: string,
  formulario: FormData,
): Promise<string> {
  const email = formulario.get("email");
  if (!esUuid(pedidoId)) return "No pudimos iniciar el pago";
  if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email)) {
    return "Revisá el email";
  }

  let url: string | null;
  try {
    url = await iniciarPago(pedidoId, email);
  } catch (error) {
    console.error("Error al iniciar el pago", error);
    return "Mercado Pago no respondió. Probá de nuevo en unos minutos.";
  }

  if (!url) {
    refresh();
    return "Este pedido ya no se puede pagar";
  }
  redirect(url);
}
