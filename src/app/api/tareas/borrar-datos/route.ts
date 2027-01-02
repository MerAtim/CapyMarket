import { createHash, timingSafeEqual } from "node:crypto";
import { variable } from "@/lib/entorno";
import { borrarDatosVencidos } from "@/lib/pedidos";

const huella = (texto: string) => createHash("sha256").update(texto).digest();

// Vercel la llama una vez por día (vercel.json) y se identifica con CRON_SECRET.
export async function GET(request: Request) {
  const recibida = request.headers.get("authorization") ?? "";
  const esperada = `Bearer ${variable("CRON_SECRET")}`;
  // Comparación de tiempo constante: no da pistas de cuánto se acertó.
  if (!timingSafeEqual(huella(recibida), huella(esperada))) {
    return new Response(null, { status: 401 });
  }

  const pedidos = await borrarDatosVencidos();
  console.log(`Datos personales borrados de ${pedidos} pedidos`);
  return Response.json({ pedidos });
}
