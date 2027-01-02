import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

vi.hoisted(() => {
  const url = new URL(process.env.DATABASE_URL!);
  url.searchParams.set("options", "-c search_path=prueba_productos");
  process.env.DATABASE_URL = url.href;
});
vi.mock("./admin", () => ({ exigirAdmin: vi.fn() }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));

import { editarPrecio, editarStock } from "./acciones-admin";
import { exigirAdmin } from "./admin";
import { db } from "./db";
import { buscarPedido, crearPedido } from "./pedidos";
import { cambiarPrecio, moverStock } from "./productos-admin";

const ANA = {
  origen: "203.0.113.7",
  huella: "huella-de-ana",
  entrega: { nombre: "Ana Prueba", telefono: "11 5555-0000", direccion: "Calle Falsa 123" },
};
const comprar = (id: string, cantidad: number) =>
  crearPedido(id, [{ productoId: 1, cantidad }], cantidad * 1000, ANA);

beforeAll(async () => {
  await db.query("DROP SCHEMA IF EXISTS prueba_productos CASCADE");
  await db.query("CREATE SCHEMA prueba_productos");
  for (const archivo of (await readdir("db/migraciones")).sort()) {
    await db.query(await readFile(`db/migraciones/${archivo}`, "utf8"));
  }
});

// Un solo producto: 10 duraznos a $ 10.
beforeEach(async () => {
  vi.mocked(exigirAdmin).mockReset().mockResolvedValue({ nombre: "Mer" });
  await db.query("TRUNCATE items_pedido, pedidos, productos RESTART IDENTITY");
  await db.query(
    `INSERT INTO productos (slug, nombre, unidad, precio_centavos, stock, imagen)
     VALUES ('duraznos', 'Duraznos', 'por kilo', 1000, 10, '')`,
  );
});

afterAll(async () => {
  await db.query("DROP SCHEMA prueba_productos CASCADE");
  await db.end();
});

const producto = async () =>
  (await db.query("SELECT stock, precio_centavos AS precio FROM productos")).rows[0];
const formulario = (valor: string) => {
  const datos = new FormData();
  datos.set("valor", valor);
  return datos;
};
const VACIO = { mensaje: "", fallo: false, escrito: "" };

test("sumar stock no pisa una venta hecha mientras tanto: 10 - 2 + 5 = 13", async () => {
  await comprar(randomUUID(), 2);
  expect(await moverStock(1, 5)).toBe(13);
});

test("ventas y movimientos a la vez no pierden ninguna unidad", async () => {
  await Promise.all([
    ...Array.from({ length: 5 }, () => comprar(randomUUID(), 1)),
    ...Array.from({ length: 5 }, () => moverStock(1, 3)),
  ]);
  expect((await producto()).stock).toBe(10 - 5 + 15);
});

test.each([-11, 100_000])("no deja el stock fuera de rango: %i", async (diferencia) => {
  expect(await moverStock(1, diferencia)).toBeNull();
  expect((await producto()).stock).toBe(10);
});

test("un producto que no existe no cambia nada", async () => {
  expect(await moverStock(999, 1)).toBeNull();
  expect(await cambiarPrecio(999, 1)).toBe(false);
});

test("cambiar el precio no modifica los pedidos ya hechos", async () => {
  const id = randomUUID();
  await comprar(id, 1);
  expect(await cambiarPrecio(1, 9999)).toBe(true);
  expect((await producto()).precio).toBe(9999);
  expect((await buscarPedido(id))?.items[0].precioCentavos).toBe(1000);
});

test.each(["", "0", "1.5", "cinco", "5 5", "--3", "999999"])(
  "rechaza el movimiento %j y devuelve lo escrito",
  async (valor) => {
    expect(await editarStock(1, VACIO, formulario(valor))).toMatchObject({
      fallo: true,
      escrito: valor,
    });
    expect((await producto()).stock).toBe(10);
  },
);

test("las acciones guardan lo que se escribió", async () => {
  expect((await editarStock(1, VACIO, formulario("-3"))).mensaje).toContain("7");
  expect((await editarPrecio(1, VACIO, formulario("1.500"))).fallo).toBe(false);
  expect(await producto()).toEqual({ stock: 7, precio: 150000 });
});

test("sin permiso no cambia nada", async () => {
  vi.mocked(exigirAdmin).mockRejectedValue(new Error("sin permiso"));
  await expect(editarStock(1, VACIO, formulario("5"))).rejects.toThrow("sin permiso");
  await expect(editarPrecio(1, VACIO, formulario("1"))).rejects.toThrow("sin permiso");
  expect(await producto()).toEqual({ stock: 10, precio: 1000 });
});
