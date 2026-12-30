const formato = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  trailingZeroDisplay: "stripIfInteger",
});

/** 150000 centavos → "$ 1.500" */
export function formatearPrecio(centavos: number): string {
  return formato.format(centavos / 100);
}
