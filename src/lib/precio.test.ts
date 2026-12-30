import { expect, test } from "vitest";
import { formatearPrecio } from "./precio";

// Intl separa el "$" con un espacio especial; lo normalizamos para comparar.
const texto = (centavos: number) => formatearPrecio(centavos).replace(/\s/g, " ");

test("muestra miles con punto y sin decimales cuando es redondo", () => {
  expect(texto(1050000)).toBe("$ 10.500");
});

test("muestra los centavos cuando los hay", () => {
  expect(texto(150050)).toBe("$ 1.500,50");
});
