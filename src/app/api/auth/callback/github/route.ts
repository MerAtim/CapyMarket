import { connection } from "next/server";
import { obtenerAuth } from "@/lib/auth";

// Adonde vuelve GitHub. Es la única dirección de Better Auth que publicamos:
// entrar y salir se hace con acciones del servidor.
export async function GET(request: Request) {
  await connection(); // Sin esto, Next la ejecuta al compilar, cuando no hay claves.
  return obtenerAuth().handler(request);
}
