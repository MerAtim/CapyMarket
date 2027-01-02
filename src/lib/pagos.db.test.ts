import { createHmac, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

const CLAVE = "clave-de-prueba";

vi.hoisted(() => {
  const url = new URL(process.env.DATABASE_URL!);
  url.searchParams.set("options", "-c search_path=prueba_pagos");
  process.env.DATABASE_URL = url.href;
});
// Mercado Pago simulado: cada test decide qué responde.
vi.mock("./mercadopago", () => ({ crearOrden: vi.fn(), consultarOrden: vi.fn() }));

import { POST } from "@/app/api/mercadopago/webhook/route";
import { db } from "./db";
import { consultarOrden, crearOrden } from "./mercadopago";
import { cancelarPedido, iniciarPago, liberarVencidos } from "./pagos";
import { buscarPedido, crearPedido } from "./pedidos";

let pedidoId: string;

beforeAll(async () => {
  await db.query("DROP SCHEMA IF EXISTS prueba_pagos CASCADE");
  await db.query("CREATE SCHEMA prueba_pagos");
  for (const archivo of ["001_productos.sql", "003_pedidos.sql", "004_pagos.sql", "005_origen_pedidos.sql", "006_entrega_pedidos.sql", "007_comprador_pedidos.sql", "008_envios.sql", "009_devoluciones.sql"]) {
    await db.query(await readFile(`db/migraciones/${archivo}`, "utf8"));
  }
});

// Cada test arranca con 10 unidades, 3 reservadas y una order ya creada.
beforeEach(async () => {
  vi.stubEnv("MP_WEBHOOK_SECRET", CLAVE);
  vi.mocked(consultarOrden).mockReset();
  vi.mocked(crearOrden).mockReset().mockResolvedValue({ id: "ORD1", checkoutUrl: "https://mp/1" });
  await db.query("TRUNCATE items_pedido, pedidos, productos RESTART IDENTITY");
  await db.query(
    `INSERT INTO productos (slug, nombre, unidad, precio_centavos, stock, imagen)
     VALUES ('a', 'A', 'u', 1000, 10, '')`,
  );
  pedidoId = randomUUID();
  await crearPedido(pedidoId, [{ productoId: 1, cantidad: 3 }], 3000, {
    origen: "203.0.113.7",
    huella: "huella-de-ana",
    entrega: { nombre: "Ana Prueba", telefono: "11 5555-0000", direccion: "Calle Falsa 123" },
  });
  await iniciarPago(pedidoId, "a@b.com");
});

afterAll(async () => {
  await db.query("DROP SCHEMA prueba_pagos CASCADE");
  await db.end();
});

// Mercado Pago manda el id en mayúsculas en la URL, pero lo firma en minúsculas.
function notificar(clave = CLAVE, ordenId = "ORD1") {
  const v1 = createHmac("sha256", clave)
    .update(`id:${ordenId.toLowerCase()};request-id:req1;ts:1700000000;`)
    .digest("hex");
  return POST(
    new Request(`http://tienda/api?data.id=${ordenId}&type=order`, {
      method: "POST",
      headers: { "x-signature": `ts=1700000000,v1=${v1}`, "x-request-id": "req1" },
    }),
  );
}

const responde = (estado: string, detalle: string) =>
  vi.mocked(consultarOrden).mockResolvedValue({ estado, detalle });

async function situacion() {
  const { rows } = await db.query("SELECT stock FROM productos");
  return [(await buscarPedido(pedidoId))?.estado, rows[0].stock];
}

test("un pago acreditado marca el pedido, aunque el aviso llegue repetido", async () => {
  responde("processed", "accredited");
  const respuestas = await Promise.all([notificar(), notificar(), notificar()]);
  expect(respuestas.map((r) => r.status)).toEqual([200, 200, 200]);
  expect(await situacion()).toEqual(["pagado", 7]);
});

test("con firma falsa responde 401 y ni consulta a Mercado Pago", async () => {
  expect((await notificar("otra-clave")).status).toBe(401);
  expect(consultarOrden).not.toHaveBeenCalled();
  expect(await situacion()).toEqual(["pendiente", 7]);
});

test("sin clave configurada no acepta nada", async () => {
  vi.stubEnv("MP_WEBHOOK_SECRET", "");
  await expect(notificar("")).rejects.toThrow("MP_WEBHOOK_SECRET");
});

test.each([
  ["created", "created"],
  ["processing", "in_process"],
  ["failed", "high_risk"],
  ["processed", "refunded"],
])("%s / %s no cuenta como pagado", async (estado, detalle) => {
  responde(estado, detalle);
  await notificar();
  expect(await situacion()).toEqual(["pendiente", 7]);
});

test("si la order se cancela, el stock vuelve una sola vez", async () => {
  responde("canceled", "canceled");
  await Promise.all([notificar(), notificar()]);
  expect(await situacion()).toEqual(["cancelado", 10]);
});

test("un pago que llega después de cancelar queda para devolver", async () => {
  await cancelarPedido(pedidoId);
  responde("processed", "accredited");
  await notificar();
  await notificar();
  expect(await situacion()).toEqual(["a_devolver", 10]);
});

test("al pagar o cancelar se borra la IP del comprador", async () => {
  const origen = async () => (await db.query("SELECT origen FROM pedidos")).rows[0].origen;
  expect(await origen()).toBe("203.0.113.7");
  responde("processed", "accredited");
  await notificar();
  expect(await origen()).toBeNull();

  await db.query("UPDATE pedidos SET estado = 'pendiente', origen = 'x'");
  await cancelarPedido(pedidoId);
  expect(await origen()).toBeNull();
});

test("un aviso de pago repetido no hace retroceder un pedido enviado", async () => {
  await db.query("UPDATE pedidos SET estado = 'enviado'");
  responde("processed", "accredited");
  await notificar();
  expect(await situacion()).toEqual(["enviado", 7]);
});

test("ignora una order que no es de la tienda", async () => {
  expect((await notificar(CLAVE, "ORD999")).status).toBe(200);
  expect(consultarOrden).not.toHaveBeenCalled();
});

test("pasada una hora libera el stock, pero no el de un pedido pagado", async () => {
  await liberarVencidos();
  expect(await situacion()).toEqual(["pendiente", 7]);

  await db.query("UPDATE pedidos SET creado = now() - interval '61 minutes'");
  await db.query("UPDATE pedidos SET estado = 'pagado'");
  await liberarVencidos();
  expect(await situacion()).toEqual(["pagado", 7]);

  await db.query("UPDATE pedidos SET estado = 'pendiente'");
  await Promise.all([liberarVencidos(), liberarVencidos()]);
  expect(await situacion()).toEqual(["cancelado", 10]);
});

test("volver a tocar Pagar reutiliza la misma order", async () => {
  expect(await iniciarPago(pedidoId, "a@b.com")).toBe("https://mp/1");
  expect(crearOrden).toHaveBeenCalledTimes(1);
});
