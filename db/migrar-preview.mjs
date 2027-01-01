// Corre antes de compilar en Vercel. En las versiones de prueba (preview), aplica
// las migraciones en su propia copia de la base. En producción se aplican a mano.
import { createHash } from "node:crypto";

// Huella de la dirección de la base de producción: sirve para reconocerla sin publicarla.
const PRODUCCION = "c6f48dbd2a1e7fa1ec0ed8fae095de4621c08d792f00aa7e08834e7d787d7365";

const { VERCEL_ENV, VERCEL_PROJECT_PRODUCTION_URL, DATABASE_URL } = process.env;

if (VERCEL_ENV !== "preview" || VERCEL_PROJECT_PRODUCTION_URL !== "capymarketnext.vercel.app") {
  console.log("No es una versión de prueba de la tienda: no se aplican migraciones.");
} else {
  if (!DATABASE_URL) throw new Error("Falta DATABASE_URL en la versión de prueba");

  // Neon usa dos direcciones para la misma base: con y sin "-pooler".
  const servidor = new URL(DATABASE_URL).hostname.replace("-pooler", "");
  if (createHash("sha256").update(servidor).digest("hex") === PRODUCCION) {
    throw new Error(
      "Esta versión de prueba usa la base de PRODUCCIÓN. En Vercel, activá " +
        "'Create Database Branch For Deployment' para Preview.",
    );
  }
  console.log("Base de prueba separada de producción. Aplicando migraciones…");
  await import("./migrar.mjs");
}
