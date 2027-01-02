import { expect, test } from "vitest";
import { leerEntrega, revisarEntrega } from "./entrega";

const BUENA = { nombre: "Ana", telefono: "11 5555-0000", direccion: "Calle Falsa 123, Morón" };

function formulario(campos: Record<string, string | Blob>) {
  const datos = new FormData();
  for (const [campo, valor] of Object.entries(campos)) datos.set(campo, valor);
  return datos;
}

test("limpia los espacios de más", () => {
  const datos = formulario({ ...BUENA, nombre: "  Ana \n  Paz " });
  expect(leerEntrega(datos)).toEqual({ ...BUENA, nombre: "Ana Paz" });
});

test("si falta un campo o mandan un archivo, queda vacío", () => {
  expect(leerEntrega(formulario({ nombre: new Blob(["x"]) }))).toEqual({
    nombre: "",
    telefono: "",
    direccion: "",
  });
});

test.each(["11 5555-0000", "+54 9 (11) 5555-0000", "1155550000"])(
  "acepta el teléfono %s",
  (telefono) => expect(revisarEntrega({ ...BUENA, telefono })).toEqual({}),
);

test.each([
  ["nombre", ""],
  ["nombre", "a".repeat(81)],
  ["telefono", "1234567"],
  ["telefono", "llamame al 1155550000"],
  ["telefono", "1".repeat(16)],
  ["direccion", "acá"],
  ["direccion", "a".repeat(201)],
])("rechaza %s: %j y avisa solo en ese campo", (campo, valor) => {
  expect(Object.keys(revisarEntrega({ ...BUENA, [campo]: valor }))).toEqual([campo]);
});
