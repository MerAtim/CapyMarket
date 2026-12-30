import "server-only"; // Si un componente del navegador importa esto, el build falla.
import { Pool } from "pg";

// En desarrollo Next recarga los módulos: guardar el pool evita abrir conexiones de más.
const global_ = globalThis as unknown as { pool?: Pool };

export const db =
  global_.pool ?? new Pool({ connectionString: process.env.DATABASE_URL });

if (process.env.NODE_ENV !== "production") global_.pool = db;
