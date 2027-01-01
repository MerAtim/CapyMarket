import { describe, expect, test } from "vitest";
import {
  armarLineas,
  calcularTotal,
  esIdValido,
  leerCarrito,
  MAXIMO_POR_PRODUCTO,
  ponerCantidad,
  sumarUnidades,
} from "./carrito";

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
    expect(ponerCantidad({}, 1, 15, 4)).toEqual({ 1: 4 });
  });

  test("no supera el máximo por producto aunque haya stock", () => {
    expect(ponerCantidad({}, 1, 4000, 4000)).toEqual({ 1: MAXIMO_POR_PRODUCTO });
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

test("las líneas, las unidades y el total se ajustan al stock", () => {
  const productos = [
    { id: 1, stock: 2, precioCentavos: 1000 },
    { id: 2, stock: 9, precioCentavos: 500 },
  ];
  const lineas = armarLineas({ 1: 5, 2: 3 }, productos);

  expect(lineas.map((l) => [l.pedida, l.cantidad])).toEqual([[5, 2], [3, 3]]);
  expect(sumarUnidades(lineas)).toBe(5);
  expect(calcularTotal(lineas)).toBe(3500);
});

test("una cookie editada a mano no supera el máximo por producto", () => {
  const [linea] = armarLineas({ 1: 4000 }, [{ id: 1, stock: 4000 }]);
  expect(linea.cantidad).toBe(MAXIMO_POR_PRODUCTO);
});

test("esIdValido rechaza lo que no es un id", () => {
  expect([1, 0, -1, 1.5, "1", null].map(esIdValido)).toEqual([
    true, false, false, false, false, false,
  ]);
});
