import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

// Los tests usan un esquema propio: no tocan los datos de la tienda.
vi.hoisted(() => {
  const url = new URL(process.env.DATABASE_URL!);
  url.searchParams.set("options", "-c search_path=prueba_pedidos");
  process.env.DATABASE_URL = url.href;
});

import { db } from "./db";
import { buscarEntrega, buscarPedido, crearPedido, MAXIMO_PENDIENTES } from "./pedidos";

const PRECIO = 1000;
const ORIGEN = "203.0.113.7";
const ENTREGA = { nombre: "Ana Prueba", telefono: "11 5555-0000", direccion: "Calle Falsa 123" };
const ANA = { origen: ORIGEN, huella: "huella-de-ana", entrega: ENTREGA };

beforeAll(async () => {
  await db.query("DROP SCHEMA IF EXISTS prueba_pedidos CASCADE");
  await db.query("CREATE SCHEMA prueba_pedidos");
  for (const archivo of ["001_productos.sql", "003_pedidos.sql", "004_pagos.sql", "005_origen_pedidos.sql", "006_entrega_pedidos.sql", "007_comprador_pedidos.sql"]) {
    await db.query(await readFile(`db/migraciones/${archivo}`, "utf8"));
  }
});

beforeEach(async () => {
  await db.query("TRUNCATE items_pedido, pedidos, productos RESTART IDENTITY");
  await db.query(
    `INSERT INTO productos (slug, nombre, unidad, precio_centavos, stock, imagen)
     VALUES ('a', 'A', 'u', $1, 1, ''), ('b', 'B', 'u', $1, 10, '')`,
    [PRECIO],
  );
});

afterAll(async () => {
  await db.query("DROP SCHEMA prueba_pedidos CASCADE");
  await db.end();
});

async function stocks() {
  const { rows } = await db.query("SELECT stock FROM productos ORDER BY id");
  return rows.map((fila) => fila.stock);
}

async function cantidadDePedidos() {
  const { rows } = await db.query("SELECT count(*)::int AS n FROM pedidos");
  return rows[0].n;
}

test("20 personas compran la última unidad a la vez: gana una sola", async () => {
  const resultados = await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      crearPedido(randomUUID(), [{ productoId: 1, cantidad: 1 }], PRECIO, { ...ANA, origen: `origen-${i}` }),
    ),
  );
  expect(resultados.filter((r) => r === "creado")).toHaveLength(1);
  expect(await cantidadDePedidos()).toBe(1);
  expect(await stocks()).toEqual([0, 10]);
});

test("si falta un producto, no se descuenta ninguno", async () => {
  const items = [
    { productoId: 1, cantidad: 2 },
    { productoId: 2, cantidad: 3 },
  ];
  expect(await crearPedido(randomUUID(), items, 5 * PRECIO, ANA)).toBe("cambio");
  expect(await crearPedido(randomUUID(), [...items].reverse(), 5 * PRECIO, ANA)).toBe("cambio");
  expect(await stocks()).toEqual([1, 10]);
  expect(await cantidadDePedidos()).toBe(0);
});

test("un doble clic crea un solo pedido", async () => {
  const id = randomUUID();
  const comprar = () => crearPedido(id, [{ productoId: 2, cantidad: 1 }], PRECIO, ANA);
  expect(await Promise.all([comprar(), comprar()])).toEqual(["creado", "creado"]);
  expect(await stocks()).toEqual([1, 9]);
});

test("si el precio cambió, no cobra un total distinto del que se vio", async () => {
  await db.query("UPDATE productos SET precio_centavos = 9999 WHERE id = 2");
  const resultado = await crearPedido(randomUUID(), [{ productoId: 2, cantidad: 1 }], PRECIO, ANA);
  expect(resultado).toBe("cambio");
  expect(await stocks()).toEqual([1, 10]);
});

test("el pedido conserva el precio del momento de la compra", async () => {
  const id = randomUUID();
  await crearPedido(id, [{ productoId: 2, cantidad: 2 }], 2 * PRECIO, ANA);
  await db.query("UPDATE productos SET precio_centavos = 9999");
  expect((await buscarPedido(id))?.items[0].precioCentavos).toBe(PRECIO);
});

async function entregas() {
  return (await db.query("SELECT nombre, telefono, direccion FROM pedidos")).rows;
}

test("guarda los datos de entrega, pero no los muestra con el pedido", async () => {
  const id = randomUUID();
  await crearPedido(id, [{ productoId: 2, cantidad: 1 }], PRECIO, ANA);
  expect(await entregas()).toEqual([ENTREGA]);
  // La página del pedido todavía la ve cualquiera que tenga el link.
  expect(JSON.stringify(await buscarPedido(id))).not.toContain(ENTREGA.direccion);
});

test("los datos de entrega los ve solo quien hizo el pedido", async () => {
  const id = randomUUID();
  await crearPedido(id, [{ productoId: 2, cantidad: 1 }], PRECIO, ANA);
  expect(await buscarEntrega(id, ANA.huella)).toEqual(ENTREGA);
  expect(await buscarEntrega(id, "huella-de-otra-persona")).toBeNull();
  expect(await buscarEntrega(id, null)).toBeNull();
});

test("un pedido viejo, sin comprador ni entrega, no muestra datos a nadie", async () => {
  const id = randomUUID();
  await db.query("INSERT INTO pedidos (id) VALUES ($1)", [id]);
  expect(await buscarEntrega(id, null)).toBeNull();
  expect(await buscarEntrega(id, ANA.huella)).toBeNull();
});

test("si la compra falla, tampoco quedan los datos de entrega", async () => {
  const sinStock = [{ productoId: 1, cantidad: 2 }];
  expect(await crearPedido(randomUUID(), sinStock, 2 * PRECIO, ANA)).toBe("cambio");
  expect(await entregas()).toEqual([]);
});

test("la base rechaza una entrega incompleta", async () => {
  await expect(
    db.query("INSERT INTO pedidos (id, nombre) VALUES ($1, 'Ana')", [randomUUID()]),
  ).rejects.toThrow("pedidos_entrega_completa");
});

const pedirUno = (origen: string) =>
  crearPedido(randomUUID(), [{ productoId: 2, cantidad: 1 }], PRECIO, { ...ANA, origen });

test("una conexión no supera el límite de pedidos sin pagar, ni mandándolos a la vez", async () => {
  const resultados = await Promise.all(
    Array.from({ length: MAXIMO_PENDIENTES + 4 }, () => pedirUno(ORIGEN)),
  );
  expect(resultados.filter((r) => r === "creado")).toHaveLength(MAXIMO_PENDIENTES);
  expect(resultados.filter((r) => r === "limite")).toHaveLength(4);
  expect(await stocks()).toEqual([1, 10 - MAXIMO_PENDIENTES]);
  expect(await pedirUno("198.51.100.1")).toBe("creado"); // Otra conexión compra igual.
});

test("los pedidos pagados o vencidos no cuentan para el límite", async () => {
  for (let i = 0; i < MAXIMO_PENDIENTES; i++) await pedirUno(ORIGEN);
  expect(await pedirUno(ORIGEN)).toBe("limite");

  await db.query("UPDATE pedidos SET estado = 'pagado'");
  expect(await pedirUno(ORIGEN)).toBe("creado");

  await db.query("UPDATE pedidos SET estado = 'pendiente', creado = now() - interval '61 minutes'");
  expect(await pedirUno(ORIGEN)).toBe("creado");
});
