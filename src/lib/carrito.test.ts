import { describe, expect, test } from "vitest";
import { contarUnidades, esIdValido, leerCarrito, ponerCantidad } from "./carrito";

describe("leerCarrito", () => {
  test("lee un carrito válido", () => {
    expect(leerCarrito('{"1":2,"5":1}')).toEqual({ 1: 2, 5: 1 });
  });

  test.each([undefined, "", "no es json", "null", "[1,2]", '"hola"'])(
    "con %j devuelve un carrito vacío",
    (texto) => expect(leerCarrito(texto)).toEqual({}),
  );

  test("descarta ids y cantidades inválidos", () => {
    const cookie = '{"1":-3,"2":1.5,"3":"4","abc":1,"99999999999":1,"6":2}';
    expect(leerCarrito(cookie)).toEqual({ 6: 2 });
  });
});

describe("ponerCantidad", () => {
  test("no supera el stock", () => {
    expect(ponerCantidad({}, 1, 15, 10)).toEqual({ 1: 10 });
  });

  test("con cero quita el producto", () => {
    expect(ponerCantidad({ 1: 1, 2: 3 }, 1, 0, 10)).toEqual({ 2: 3 });
  });

  test("no modifica el carrito original", () => {
    const original = { 1: 1 };
    ponerCantidad(original, 1, 5, 10);
    expect(original).toEqual({ 1: 1 });
  });
});

test("contarUnidades suma todas las cantidades", () => {
  expect(contarUnidades({ 1: 2, 5: 3 })).toBe(5);
});

test("esIdValido rechaza lo que no es un id", () => {
  expect([1, 0, -1, 1.5, "1", null].map(esIdValido)).toEqual([
    true, false, false, false, false, false,
  ]);
});
