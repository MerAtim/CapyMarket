import { obtenerAuth } from "@/lib/auth";

// Adonde vuelve GitHub. Es la única dirección de Better Auth que publicamos:
// entrar y salir se hace con acciones del servidor.
export function GET(request: Request) {
  return obtenerAuth().handler(request);
}
