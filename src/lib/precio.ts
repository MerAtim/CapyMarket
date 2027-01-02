const formato = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  trailingZeroDisplay: "stripIfInteger",
});

/** 150000 centavos → "$ 1.500" */
export function formatearPrecio(centavos: number): string {
  return formato.format(centavos / 100);
}

const PRECIO_MAXIMO = 10_000_000; // $ 100.000, en centavos.

/**
 * Lee un precio escrito a la argentina ("1.500" o "1500,50") y lo pasa a centavos.
 * Rechaza lo dudoso: "1.5" podría ser uno y medio o un error de tipeo.
 */
export function leerPrecio(texto: string): number | null {
  const partes = /^(\d{1,3}(?:\.\d{3})+|\d{1,9})(?:,(\d{1,2}))?$/.exec(texto.trim());
  if (!partes) return null;
  const pesos = Number(partes[1].replaceAll(".", ""));
  const centavos = pesos * 100 + Number((partes[2] ?? "").padEnd(2, "0"));
  return centavos > 0 && centavos <= PRECIO_MAXIMO ? centavos : null;
}

/** El precio como se escribe en un campo: sin el signo $. */
export function precioEditable(centavos: number): string {
  return (centavos / 100).toLocaleString("es-AR", {
    minimumFractionDigits: centavos % 100 === 0 ? 0 : 2,
    useGrouping: "always",
  });
}
