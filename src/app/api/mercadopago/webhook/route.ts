import { InvalidWebhookSignatureError, WebhookSignatureValidator } from "mercadopago";
import { variable } from "@/lib/entorno";
import { verificarOrden } from "@/lib/pagos";

// Mercado Pago llama acá, de servidor a servidor. Si no respondemos 200, reintenta.
export async function POST(request: Request) {
  const parametros = new URL(request.url).searchParams;
  const dataId = parametros.get("data.id");

  try {
    WebhookSignatureValidator.validate({
      xSignature: request.headers.get("x-signature"),
      xRequestId: request.headers.get("x-request-id"),
      dataId,
      secret: variable("MP_WEBHOOK_SECRET"),
    });
  } catch (error) {
    if (!(error instanceof InvalidWebhookSignatureError)) throw error;
    return new Response(null, { status: 401 });
  }

  // La notificación solo avisa que algo cambió. El estado se lo preguntamos a la API.
  if (parametros.get("type") === "order" && dataId) await verificarOrden(dataId);
  return new Response(null, { status: 200 });
}
