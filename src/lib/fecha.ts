// El servidor de Vercel usa la hora UTC: hay que pedir la de Argentina.
const formato = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function formatearFecha(fecha: Date): string {
  return formato.format(fecha);
}
