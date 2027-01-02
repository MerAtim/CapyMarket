"use client";

import { useActionState } from "react";
import { editarPrecio, editarStock, type EstadoEdicion } from "@/lib/acciones-admin";

const INICIAL: EstadoEdicion = { mensaje: "", fallo: false, escrito: "" };

type CampoProps = {
  id: string;
  etiqueta: string;
  producto: string;
  ayuda: string;
  inicial: string;
  accion: (anterior: EstadoEdicion, formulario: FormData) => Promise<EstadoEdicion>;
};

function Campo({ id, etiqueta, producto, ayuda, inicial, accion }: CampoProps) {
  const [estado, enviar, enviando] = useActionState(accion, INICIAL);

  return (
    <form action={enviar} className="w-full sm:w-64">
      <label htmlFor={id} className="font-semibold">
        {etiqueta}
        <span className="sr-only"> de {producto}</span>
      </label>
      <div className="mt-1 flex gap-2">
        <input
          id={id}
          name="valor"
          required
          autoComplete="off"
          placeholder={ayuda}
          // Si falló, vuelve lo que se escribió para corregirlo.
          defaultValue={estado.fallo ? estado.escrito : inicial}
          aria-invalid={estado.fallo || undefined}
          aria-describedby={`${id}-mensaje`}
          className="min-h-11 w-full min-w-0 rounded-lg border border-suave px-3 tabular-nums aria-invalid:border-error"
        />
        <button
          disabled={enviando}
          className="min-h-11 rounded-lg border border-suave px-4 font-semibold disabled:opacity-60"
        >
          Guardar
          <span className="sr-only"> {etiqueta} de {producto}</span>
        </button>
      </div>
      <p
        id={`${id}-mensaje`}
        role="status"
        className={`mt-1 min-h-6 ${estado.fallo ? "font-semibold text-error" : "text-suave"}`}
      >
        {estado.mensaje}
      </p>
    </form>
  );
}

type Props = { id: number; nombre: string; precio: string };

export function EditarProducto({ id, nombre, precio }: Props) {
  return (
    <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
      <Campo
        id={`stock-${id}`}
        etiqueta="Sumar o restar unidades"
        producto={nombre}
        ayuda="Ej.: 5 o -3"
        inicial=""
        accion={editarStock.bind(null, id)}
      />
      <Campo
        id={`precio-${id}`}
        etiqueta="Precio en pesos"
        producto={nombre}
        ayuda="Ej.: 1.500"
        inicial={precio}
        accion={editarPrecio.bind(null, id)}
      />
    </div>
  );
}
