import "server-only";

/** Falla con un mensaje claro si falta una variable, en vez de seguir con un vacío. */
export function variable(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta la variable de entorno ${nombre}`);
  return valor;
}
