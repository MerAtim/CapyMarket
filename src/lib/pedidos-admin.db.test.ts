import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

vi.hoisted(() => {
  const url = new URL(process.env.DATABASE_URL!);
  url.searchParams.set("options", "-c search_path=prueba_admin");
  process.env.DATABASE_URL = url.href;
});
vi.mock("./admin", () => ({ exigirAdmin: vi.fn() }));

import { exigirAdmin } from "./admin";
import { db } from "./db";
import { avanzarPedido, buscarDetalle, listarPedidos, POR_PAGINA, tieneSiguiente } from "./pedidos-admin";

beforeAll(async () => {
  await db.query("DROP SCHEMA IF EXISTS prueba_admin CASCADE");
  await db.query("CREATE SCHEMA prueba_admin");
  for (const archivo of (await readdir("db/migraciones")).sort()) {
    await db.query(await readFile(`db/migraciones/${archivo}`, "utf8"));
  }
});

// 45 pedidos, uno por minuto: el 1 es el más nuevo. Cada tercero está pagado.
beforeEach(async () => {
  vi.mocked(exigirAdmin).mockReset().mockResolvedValue({ nombre: "Mer" });
  await db.query("TRUNCATE items_pedido, pedidos");
  await db.query(
    `INSERT INTO pedidos (id, estado, creado, nombre, telefono, direccion)
     SELECT gen_random_uuid(), CASE WHEN n % 3 = 0 THEN 'pagado' ELSE 'pendiente' END,
            now() - make_interval(mins => n), 'Persona ' || n, '1155550000', 'Calle ' || n
       FROM generate_series(1, 45) AS n`,
  );
  await db.query(
    `INSERT INTO items_pedido (pedido_id, producto_id, cantidad, precio_centavos)
     SELECT id, p, 2, 1000 FROM pedidos, generate_series(1, 2) AS p`,
  );
});

afterAll(async () => {
  await db.query("DROP SCHEMA prueba_admin CASCADE");
  await db.end();
});

test("muestra de a una página, del más nuevo al más viejo", async () => {
  const primera = await listarPedidos(null, 1);
  expect(primera).toMatchObject({ cantidad: 45, pagina: 1, paginas: 3 });
  expect(primera.pedidos).toHaveLength(POR_PAGINA);
  expect(primera.pedidos[0]).toMatchObject({ nombre: "Persona 1", totalCentavos: 4000 });

  const todas = [primera, await listarPedidos(null, 2), await listarPedidos(null, 3)];
  const nombres = todas.flatMap((p) => p.pedidos.map((x) => x.nombre));
  expect(nombres).toEqual(Array.from({ length: 45 }, (_, i) => `Persona ${i + 1}`));
});

test("filtra por estado y cuenta solo esos", async () => {
  const { pedidos, cantidad, paginas } = await listarPedidos("pagado", 1);
  expect([cantidad, paginas]).toEqual([15, 1]);
  expect(new Set(pedidos.map((p) => p.estado))).toEqual(new Set(["pagado"]));
});

test.each([
  [-5, 1],
  [0, 1],
  [999, 3],
])("la página %i muestra la %i", async (pedida, mostrada) => {
  expect((await listarPedidos(null, pedida)).pagina).toBe(mostrada);
});

test("sin pedidos no falla", async () => {
  expect(await listarPedidos("a_devolver", 1)).toMatchObject({
    pedidos: [],
    cantidad: 0,
    pagina: 1,
    paginas: 1,
  });
});

test("el detalle trae productos y entrega, o null si ya se borró", async () => {
  const { id } = (await listarPedidos(null, 1)).pedidos[0];
  const detalle = await buscarDetalle(id);
  expect(detalle?.items).toHaveLength(2);
  expect(detalle?.entrega).toEqual({
    nombre: "Persona 1",
    telefono: "1155550000",
    direccion: "Calle 1",
  });

  await db.query("UPDATE pedidos SET nombre = NULL, telefono = NULL, direccion = NULL");
  expect((await buscarDetalle(id))?.entrega).toBeNull();
  expect(await buscarDetalle(randomUUID())).toBeNull();
});

async function ponerEstado(estado: string) {
  const { id } = (await listarPedidos(null, 1)).pedidos[0];
  await db.query("UPDATE pedidos SET estado = $2 WHERE id = $1", [id, estado]);
  return id;
}
const estadoDe = async (id: string) => (await buscarDetalle(id))?.estado;

test("avanza de pagado a enviado y de enviado a entregado", async () => {
  const id = await ponerEstado("pagado");
  expect(await avanzarPedido(id, "pagado")).toBe(true);
  expect(await estadoDe(id)).toBe("enviado");
  expect(await avanzarPedido(id, "enviado")).toBe(true);
  expect(await estadoDe(id)).toBe("entregado");
});

test.each(["pendiente", "cancelado", "a_devolver", "entregado"])(
  "un pedido %s no se puede enviar ni entregar",
  async (estado) => {
    const id = await ponerEstado(estado);
    expect(tieneSiguiente(estado)).toBe(false);
    expect(await avanzarPedido(id, "pagado")).toBe(false);
    expect(await avanzarPedido(id, "enviado")).toBe(false);
    expect(await estadoDe(id)).toBe(estado);
  },
);

test("no se puede saltear el envío", async () => {
  const id = await ponerEstado("pagado");
  expect(await avanzarPedido(id, "enviado")).toBe(false);
  expect(await estadoDe(id)).toBe("pagado");
});

test("dos clics a la vez avanzan un solo paso", async () => {
  const id = await ponerEstado("pagado");
  const clics = await Promise.all([avanzarPedido(id, "pagado"), avanzarPedido(id, "pagado")]);
  expect(clics.filter(Boolean)).toHaveLength(1);
  expect(await estadoDe(id)).toBe("enviado");
});

test("sin permiso no llega a consultar la base", async () => {
  vi.mocked(exigirAdmin).mockRejectedValue(new Error("sin permiso"));
  const consulta = vi.spyOn(db, "query");
  await expect(listarPedidos(null, 1)).rejects.toThrow("sin permiso");
  await expect(buscarDetalle(randomUUID())).rejects.toThrow("sin permiso");
  await expect(avanzarPedido(randomUUID(), "pagado")).rejects.toThrow("sin permiso");
  expect(consulta).not.toHaveBeenCalled();
  consulta.mockRestore();
});
