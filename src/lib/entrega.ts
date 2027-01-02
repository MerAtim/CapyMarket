// Reglas de los datos de entrega: funciones puras, las usa el servidor al comprar.

/** A quién y adónde llevar el pedido. Son datos personales. */
export type Entrega = { nombre: string; telefono: string; direccion: string };
/** Cuánto se guardan los datos personales. También es lo que dura la cookie del comprador. */
export const DIAS_DE_DATOS = 30;

export type ErroresEntrega = Partial<Record<keyof Entrega, string>>;

/** Lee el formulario y limpia los espacios. Lo que no es texto queda vacío. */
export function leerEntrega(formulario: FormData): Entrega {
  const leer = (campo: keyof Entrega) => {
    const valor = formulario.get(campo);
    return typeof valor === "string" ? valor.replace(/\s+/g, " ").trim() : "";
  };
  return { nombre: leer("nombre"), telefono: leer("telefono"), direccion: leer("direccion") };
}

/** Devuelve qué corregir en cada campo. Sin errores, devuelve un objeto vacío. */
export function revisarEntrega({ nombre, telefono, direccion }: Entrega): ErroresEntrega {
  const errores: ErroresEntrega = {};

  if (nombre.length < 2) errores.nombre = "Escribí tu nombre";
  else if (nombre.length > 80) errores.nombre = "Usá hasta 80 letras";

  const digitos = telefono.replace(/\D/g, "").length;
  if (!/^[\d\s()+-]{1,30}$/.test(telefono) || digitos < 8 || digitos > 15) {
    errores.telefono = "Escribí un teléfono con código de área, por ejemplo 11 5555-0000";
  }

  if (direccion.length < 5) errores.direccion = "Escribí calle, número y localidad";
  else if (direccion.length > 200) errores.direccion = "Usá hasta 200 letras";

  return errores;
}
