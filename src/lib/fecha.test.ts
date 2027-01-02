import { expect, test } from "vitest";
import { formatearFecha } from "./fecha";

test("muestra la hora de Argentina, aunque en UTC ya sea otro día", () => {
  expect(formatearFecha(new Date("2027-01-02T01:05:00Z"))).toBe("01/01/2027, 22:05");
});
