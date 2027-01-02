import { expect, test, vi } from "vitest";
import { devolverOrden } from "./mercadopago";

test("la devolución es total y siempre lleva la clave del pedido", async () => {
  vi.stubEnv("MP_ACCESS_TOKEN", "token-de-prueba");
  const pedidos: { url: string; clave: string | null; cuerpo: unknown }[] = [];
  vi.stubGlobal("fetch", async (url: string, opciones: RequestInit) => {
    pedidos.push({
      url: String(url),
      clave: new Headers(opciones.headers).get("x-idempotency-key"),
      cuerpo: opciones.body,
    });
    return Response.json({ id: "ORD1" }, { status: 201 });
  });

  await devolverOrden("ORD1", "pedido-1");
  await devolverOrden("ORD1", "pedido-1");
  vi.unstubAllGlobals();

  const esperado = {
    url: "https://api.mercadopago.com/v1/orders/ORD1/refund",
    clave: "devolucion-pedido-1",
    cuerpo: "{}",
  };
  expect(pedidos).toEqual([esperado, esperado]);
});
