"use client"; // Necesita estado: mostrar la espera y el mensaje.

import { useActionState } from "react";
import { sumarAlCarrito } from "@/lib/acciones-carrito";

export function BotonAgregar({ id, nombre }: { id: number; nombre: string }) {
  const [mensaje, agregar, enviando] = useActionState(() => sumarAlCarrito(id, 1), "");

  return (
    <form action={agregar} className="mt-auto pt-3">
      <button
        disabled={enviando}
        aria-label={`Agregar ${nombre} al carrito`}
        className="min-h-11 w-full rounded-lg bg-hoja px-4 font-semibold text-white hover:bg-hoja-oscura disabled:opacity-60"
      >
        Agregar
      </button>
      <p role="status" className="mt-1 min-h-6 text-suave">
        {mensaje}
      </p>
    </form>
  );
}
