import { isIPv6 } from "node:net";

/**
 * Saca la IP de quien visita de x-forwarded-for. Vercel pisa esa cabecera,
 * así que no se puede falsificar. En otro hosting hay que volver a revisarlo.
 */
export function leerOrigen(reenviado: string | null): string {
  const ip = reenviado?.split(",")[0].trim().toLowerCase() || "desconocido";
  if (!isIPv6(ip) || ip.includes(".")) return ip;

  // Una conexión IPv6 dispone de millones de direcciones: se cuenta la red (/64).
  const [inicio, fin] = ip.split("::");
  const grupos = inicio ? inicio.split(":") : [];
  if (fin !== undefined) {
    const finales = fin ? fin.split(":") : [];
    while (grupos.length + finales.length < 8) grupos.push("0");
    grupos.push(...finales);
  }
  return grupos.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(":");
}
