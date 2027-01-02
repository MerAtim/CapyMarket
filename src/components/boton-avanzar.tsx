"use client";

import { useActionState } from "react";
import { avanzar } from "@/lib/acciones-admin";

type Props = { id: string; desde: string; siguiente: string };

export function BotonAvanzar({ id, desde, siguiente }: Props) {
  const [mensaje, enviar, enviando] = useActionState(() => avanzar(id, desde), "");
  const texto = `Marcar como ${siguiente}`;

  return (
    <form action={enviar}>
      {siguiente && (
        <button
          disabled={enviando}
          onClick={(evento) => {
            if (!window.confirm(`¿${texto}? No se puede deshacer.`)) evento.preventDefault();
          }}
          className="mt-4 min-h-12 rounded-lg bg-hoja px-6 text-lg font-semibold text-white hover:bg-hoja-oscura disabled:opacity-60"
        >
          {enviando ? "Guardando…" : texto}
        </button>
      )}
      <p role="status" className="mt-2 font-semibold">
        {mensaje}
      </p>
    </form>
  );
}
