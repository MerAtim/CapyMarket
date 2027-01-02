import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

vi.hoisted(() => {
  const url = new URL(process.env.DATABASE_URL!);
  url.searchParams.set("options", "-c search_path=prueba_datos");
  process.env.DATABASE_URL = url.href;
});

import { GET } from "@/app/api/tareas/borrar-datos/route";
import { db } from "./db";
import { buscarPedido, crearPedido } from "./pedidos";

const CLAVE = "clave-de-prueba";
const ANA = {
  origen: "203.0.113.7",
  huella: "huella-de-ana",
  entrega: { nombre: "Ana Prueba", telefono: "11 5555-0000", direccion: "Calle Falsa 123" },
};
let pedidoId: string;

beforeAll(async () => {
  await db.query("DROP SCHEMA IF EXISTS prueba_datos CASCADE");
  await db.query("CREATE SCHEMA prueba_datos");
  for (const archivo of (await readdir("db/migraciones")).sort()) {
    await db.query(await readFile(`db/migraciones/${archivo}`, "utf8"));
  }
});

beforeEach(async () => {
  vi.stubEnv("CRON_SECRET", CLAVE);
  vi.spyOn(console, "log").mockImplementation(() => {});
  await db.query("TRUNCATE items_pedido, pedidos");
  pedidoId = randomUUID();
  const { rows } = await db.query("SELECT precio_centavos AS precio FROM productos WHERE id = 1");
  await crearPedido(pedidoId, [{ productoId: 1, cantidad: 1 }], rows[0].precio, ANA);
});

afterAll(async () => {
  await db.query("DROP SCHEMA prueba_datos CASCADE");
  await db.end();
});

const llamar = (autorizacion?: string) =>
  GET(
    new Request("http://tienda/api/tareas/borrar-datos", {
      headers: autorizacion ? { authorization: autorizacion } : {},
    }),
  );

const envejecer = (tiempo: string) =>
  db.query("UPDATE pedidos SET creado = now() - $1::interval", [tiempo]);

async function personales() {
  const { rows } = await db.query(
    "SELECT nombre, telefono, direccion, comprador, origen FROM pedidos",
  );
  return Object.values(rows[0]);
}

test("pasado el plazo borra los datos personales y conserva la venta", async () => {
  await envejecer("30 days 1 minute");
  const antes = await buscarPedido(pedidoId);

  expect(await (await llamar(`Bearer ${CLAVE}`)).json()).toEqual({ pedidos: 1 });
  expect(await personales()).toEqual([null, null, null, null, null]);
  expect(await buscarPedido(pedidoId)).toEqual(antes);

  // Repetirla no cambia nada.
  expect(await (await llamar(`Bearer ${CLAVE}`)).json()).toEqual({ pedidos: 0 });
});

test("antes del plazo no borra nada", async () => {
  await envejecer("29 days 23 hours");
  expect(await (await llamar(`Bearer ${CLAVE}`)).json()).toEqual({ pedidos: 0 });
  expect(await personales()).not.toContain(null);
});

test.each([undefined, "Bearer otra", CLAVE, "Bearer "])(
  "con la autorización %j responde 401 y no borra",
  async (autorizacion) => {
    await envejecer("31 days");
    expect((await llamar(autorizacion)).status).toBe(401);
    expect(await personales()).not.toContain(null);
  },
);

test("sin clave configurada no acepta a nadie", async () => {
  vi.stubEnv("CRON_SECRET", "");
  await expect(llamar("Bearer ")).rejects.toThrow("CRON_SECRET");
});
