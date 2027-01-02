import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { DIAS_DE_DATOS } from "./entrega";

const NOMBRE = "comprador";

/** La base guarda la huella: sirve para comparar el token, no para reconstruirlo. */
const huellaDe = (token: string) => createHash("sha256").update(token).digest("hex");

/** Huella de quien visita, o null si nunca compró desde este navegador. */
export async function obtenerComprador(): Promise<string | null> {
  const token = (await cookies()).get(NOMBRE)?.value;
  return token ? huellaDe(token) : null;
}

/** Le da un token al azar a quien compra por primera vez y devuelve su huella. */
export async function identificarComprador(): Promise<string> {
  const almacen = await cookies();
  const token = almacen.get(NOMBRE)?.value || randomBytes(32).toString("base64url");
  almacen.set(NOMBRE, token, {
    httpOnly: true, // El JavaScript del navegador no la puede leer.
    sameSite: "lax", // "strict" no la mandaría al volver de Mercado Pago.
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * DIAS_DE_DATOS,
  });
  return huellaDe(token);
}
