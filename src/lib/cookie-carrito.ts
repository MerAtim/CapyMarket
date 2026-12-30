import "server-only";
import { cookies } from "next/headers";
import { type Carrito, leerCarrito } from "./carrito";

const NOMBRE = "carrito";

export async function obtenerCarrito(): Promise<Carrito> {
  return leerCarrito((await cookies()).get(NOMBRE)?.value);
}

export async function guardarCarrito(carrito: Carrito): Promise<void> {
  (await cookies()).set(NOMBRE, JSON.stringify(carrito), {
    httpOnly: true, // El JavaScript del navegador no la puede leer.
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30, // 30 días
  });
}
