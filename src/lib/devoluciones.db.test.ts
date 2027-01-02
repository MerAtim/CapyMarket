import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

vi.hoisted(() => {
  const url = new URL(process.env.DATABASE_URL!);
  url.searchParams.set("options", "-c search_path=prueba_devoluciones");
  process.env.DATABASE_URL = url.href;
});
vi.mock("./admin", () => ({ exigirAdmin: vi.fn() }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
// Mercado Pago simulado: guarda en qué estado está la order.
vi.mock("./mercadopago", () => ({
  crearOrden: vi.fn(),
  consultarOrden: vi.fn(),
  devolverOrden: vi.fn(),
}));

import { devolver } from "./acciones-admin";
import { exigirAdmin } from "./admin";
import { db } from "./db";
import { contarADevolver, devolverPago } from "./devoluciones";
import { consultarOrden, devolverOrden } from "./mercadopago";
import { verificarOrden } from "./pagos";

let id: string;
let orden: { estado: string; detalle: string };
const DEVUELTA = { estado: "refunded", detalle: "refunded" };

beforeAll(async () => {
  await db.query("DROP SCHEMA IF EXISTS prueba_devoluciones CASCADE");
  await db.query("CREATE SCHEMA prueba_devoluciones");
  for (const archivo of (await readdir("db/migraciones")).sort()) {
    await db.query(await readFile(`db/migraciones/${archivo}`, "utf8"));
  }
});

beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(exigirAdmin).mockReset().mockResolvedValue({ nombre: "Mer" });
  orden = { estado: "processed", detalle: "accredited" };
  vi.mocked(consultarOrden).mockReset().mockImplementation(async () => orden);
  vi.mocked(devolverOrden).mockReset().mockImplementation(async () => {
    orden = DEVUELTA;
  });
  id = randomUUID();
  await db.query("TRUNCATE items_pedido, pedidos");
  await db.query("INSERT INTO pedidos (id, estado, orden_mp) VALUES ($1, 'a_devolver', 'ORD1')", [id]);
  await db.query("INSERT INTO items_pedido VALUES ($1, 1, 2, 1000)", [id]);
});

afterAll(async () => {
  await db.query("DROP SCHEMA prueba_devoluciones CASCADE");
  await db.end();
});

const estado = async () => (await db.query("SELECT estado FROM pedidos")).rows[0].estado;

test("devuelve el dinero y marca el pedido cuando Mercado Pago lo confirma", async () => {
  expect(await contarADevolver()).toBe(1);
  expect(await devolverPago(id)).toBe(true);
  expect(devolverOrden).toHaveBeenCalledWith("ORD1", id);
  expect(await estado()).toBe("devuelto");
  expect(await contarADevolver()).toBe(0);
});

test("reconoce una order devuelta aunque su estado siga en processed", async () => {
  orden = { estado: "processed", detalle: "refunded" };
  expect(await devolverPago(id)).toBe(true);
});

test("si se corta pero el dinero salió, lo reconoce sin pedirlo otra vez", async () => {
  vi.mocked(devolverOrden).mockImplementation(async () => {
    orden = DEVUELTA;
    throw new Error("se cortó la conexión");
  });
  expect(await devolverPago(id)).toBe(true);
  expect(await devolverPago(id)).toBe(false); // Ya no está para devolver.
  expect(devolverOrden).toHaveBeenCalledTimes(1);
});

test("si ya se había devuelto en un intento anterior, no lo vuelve a pedir", async () => {
  orden = DEVUELTA;
  expect(await devolverPago(id)).toBe(true);
  expect(devolverOrden).not.toHaveBeenCalled();
});

test("si Mercado Pago la rechaza o sigue en proceso, queda para reintentar", async () => {
  vi.mocked(devolverOrden).mockRejectedValueOnce(new Error("sin saldo"));
  expect(await devolver(id)).toContain("todavía no confirmó");
  expect(await estado()).toBe("a_devolver");
  expect(await devolver(id)).toBe(""); // El segundo intento funciona.
  expect(await estado()).toBe("devuelto");
});

test("si no se puede consultar, no pide la devolución a ciegas", async () => {
  vi.mocked(consultarOrden).mockRejectedValue(new Error("sin conexión"));
  expect(await devolver(id)).toContain("todavía no confirmó");
  expect(devolverOrden).not.toHaveBeenCalled();
  expect(await estado()).toBe("a_devolver");
});

test("dos clics a la vez usan la misma clave y terminan en una devolución", async () => {
  await Promise.all([devolverPago(id), devolverPago(id)]);
  const pedidos = vi.mocked(devolverOrden).mock.calls.map(([, clave]) => clave);
  expect(new Set(pedidos)).toEqual(new Set([id]));
  expect(await estado()).toBe("devuelto");
});

test.each(["pendiente", "pagado", "enviado", "entregado", "cancelado", "devuelto"])(
  "no devuelve el dinero de un pedido %s",
  async (otro) => {
    await db.query("UPDATE pedidos SET estado = $1", [otro]);
    expect(await devolverPago(id)).toBe(false);
    expect(devolverOrden).not.toHaveBeenCalled();
    expect(await estado()).toBe(otro);
  },
);

test("si se devolvió desde Mercado Pago, el aviso cierra el pedido", async () => {
  orden = DEVUELTA;
  await verificarOrden("ORD1");
  expect(await estado()).toBe("devuelto");
});

test("sin permiso no consulta ni devuelve", async () => {
  vi.mocked(exigirAdmin).mockRejectedValue(new Error("sin permiso"));
  await expect(devolverPago(id)).rejects.toThrow("sin permiso");
  await expect(contarADevolver()).rejects.toThrow("sin permiso");
  expect(consultarOrden).not.toHaveBeenCalled();
});
