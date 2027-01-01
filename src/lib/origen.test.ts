import { expect, test } from "vitest";
import { leerOrigen } from "./origen";

test.each([
  ["203.0.113.7", "203.0.113.7"],
  ["203.0.113.7, 10.0.0.1", "203.0.113.7"],
  ["::ffff:127.0.0.1", "::ffff:127.0.0.1"],
  [null, "desconocido"],
  ["", "desconocido"],
])("de %j saca %s", (cabecera, origen) => expect(leerOrigen(cabecera)).toBe(origen));

test("las direcciones IPv6 de una misma red cuentan como una sola", () => {
  expect(leerOrigen("2001:db8:0:1::5")).toBe("2001:db8:0:1");
  expect(leerOrigen("2001:0db8:0000:0001:aaaa:bbbb:cccc:dddd")).toBe("2001:db8:0:1");
  expect(leerOrigen("2001:db8:0:2::5")).not.toBe("2001:db8:0:1");
  expect(leerOrigen("::1")).toBe("0:0:0:0");
});
