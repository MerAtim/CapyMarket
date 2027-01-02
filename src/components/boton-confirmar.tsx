"use client";

import { useActionState } from "react";

type Paso = { texto: string; pregunta: string; accion: () => Promise<string> };

/** Un botón que pregunta antes de actuar. Sin paso, solo muestra el último mensaje. */
export function BotonConfirmar({ paso }: { paso: Paso | null }) {
  const [mensaje, enviar, enviando] = useActionState(
    (anterior: string) => (paso ? paso.accion() : anterior),
    "",
  );

  return (
    <form action={enviar}>
      {paso && (
        <button
          disabled={enviando}
          onClick={(evento) => {
            if (!window.confirm(paso.pregunta)) evento.preventDefault();
          }}
          className="mt-4 min-h-12 rounded-lg bg-hoja px-6 text-lg font-semibold text-white hover:bg-hoja-oscura disabled:opacity-60"
        >
          {enviando ? "Guardando…" : paso.texto}
        </button>
      )}
      <p role="status" className="mt-2 font-semibold">
        {mensaje}
      </p>
    </form>
  );
}
