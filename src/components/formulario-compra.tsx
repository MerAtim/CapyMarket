"use client";

import { useActionState, useEffect, useRef } from "react";
import { comprar, type EstadoCompra } from "@/lib/acciones-pedido";
import { DIAS_DE_DATOS } from "@/lib/entrega";

type Props = { pedidoId: string; totalVisto: number };

const INICIAL: EstadoCompra = {
  mensaje: "",
  errores: {},
  entrega: { nombre: "", telefono: "", direccion: "" },
};

const CAMPOS = [
  { nombre: "nombre", etiqueta: "Nombre y apellido", tipo: "text", maximo: 80 },
  { nombre: "telefono", etiqueta: "Teléfono", tipo: "tel", maximo: 30 },
  { nombre: "direccion", etiqueta: "Dirección y localidad", tipo: "text", maximo: 200 },
] as const;

export function FormularioCompra({ pedidoId, totalVisto }: Props) {
  const [estado, confirmar, enviando] = useActionState(
    comprar.bind(null, pedidoId, totalVisto),
    INICIAL,
  );
  const formulario = useRef<HTMLFormElement>(null);

  // Lleva a la persona al primer campo para corregir.
  useEffect(() => {
    formulario.current?.querySelector<HTMLInputElement>("[aria-invalid=true]")?.focus();
  }, [estado]);

  return (
    <form ref={formulario} action={confirmar} className="mt-8">
      <h2 className="text-2xl font-bold">Datos de entrega</h2>
      <p className="mt-2 rounded-lg border border-suave p-3">
        <strong>Esta tienda es una demostración.</strong> No se entregan productos: no
        uses tus datos reales. Los que cargues se borran después de {DIAS_DE_DATOS} días.
      </p>
      {CAMPOS.map(({ nombre, etiqueta, tipo, maximo }) => {
        const error = estado.errores[nombre];
        return (
          <div key={nombre} className="mt-4">
            <label htmlFor={nombre} className="font-semibold">
              {etiqueta}
            </label>
            <input
              id={nombre}
              name={nombre}
              type={tipo}
              maxLength={maximo}
              required
              // Sin autocompletar: el navegador ofrecería los datos verdaderos.
              autoComplete="off"
              // React vacía los campos al enviar: así vuelve lo que se escribió.
              defaultValue={estado.entrega[nombre]}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${nombre}-error` : undefined}
              className="mt-1 block min-h-12 w-full rounded-lg border border-suave px-3 text-lg aria-invalid:border-error"
            />
            {error && (
              <p id={`${nombre}-error`} className="mt-1 font-semibold text-error">
                {error}
              </p>
            )}
          </div>
        );
      })}
      <button
        disabled={enviando}
        className="mt-6 min-h-12 w-full rounded-lg bg-hoja px-4 text-lg font-semibold text-white hover:bg-hoja-oscura disabled:opacity-60"
      >
        {enviando ? "Confirmando…" : "Confirmar pedido"}
      </button>
      <p role="status" className="mt-2 font-semibold">
        {estado.mensaje}
      </p>
    </form>
  );
}
