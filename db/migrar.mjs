// Aplica, en orden, los .sql de db/migraciones que todavía no se aplicaron.
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

const carpeta = new URL("./migraciones/", import.meta.url);
const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });
await cliente.connect();

try {
  await cliente.query(
    "CREATE TABLE IF NOT EXISTS migraciones (archivo TEXT PRIMARY KEY)",
  );
  const { rows } = await cliente.query("SELECT archivo FROM migraciones");
  const aplicadas = new Set(rows.map((fila) => fila.archivo));
  const archivos = (await readdir(carpeta)).filter((a) => a.endsWith(".sql")).sort();

  for (const archivo of archivos) {
    if (aplicadas.has(archivo)) continue;
    const sql = await readFile(new URL(archivo, carpeta), "utf8");
    // Transacción: la migración entra completa o no entra.
    await cliente.query("BEGIN");
    try {
      await cliente.query(sql);
      await cliente.query("INSERT INTO migraciones (archivo) VALUES ($1)", [archivo]);
      await cliente.query("COMMIT");
      console.log(`Aplicada: ${archivo}`);
    } catch (error) {
      await cliente.query("ROLLBACK");
      throw error;
    }
  }
  console.log("Base al día.");
} finally {
  await cliente.end();
}
