import { expect, test } from "vitest";
import { formatearPrecio, leerPrecio, precioEditable } from "./precio";

// Intl separa el "$" con un espacio especial; lo normalizamos para comparar.
const texto = (centavos: number) => formatearPrecio(centavos).replace(/\s/g, " ");

test("muestra miles con punto y sin decimales cuando es redondo", () => {
  expect(texto(1050000)).toBe("$ 10.500");
});

test("muestra los centavos cuando los hay", () => {
  expect(texto(150050)).toBe("$ 1.500,50");
});

test.each([
  ["1500", 150000],
  ["1.500", 150000],
  ["1500,5", 150050],
  [" 10.500,75 ", 1050075],
  ["100.000", 10000000],
])("lee el precio %j", (texto, centavos) => expect(leerPrecio(texto)).toBe(centavos));

test.each(["", "0", "0,00", "-5", "1.5", "1,234", "1.50.0", "1500.00", "1e3", "abc", "100.000,01"])(
  "rechaza el precio %j",
  (texto) => expect(leerPrecio(texto)).toBeNull(),
);

test.each([1, 150000, 150050, 1050000])("lo que muestra el campo se vuelve a leer igual: %i", (c) =>
  expect(leerPrecio(precioEditable(c))).toBe(c),
);
