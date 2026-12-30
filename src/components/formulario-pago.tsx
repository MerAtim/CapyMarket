"use client";

import { useActionState } from "react";
import { pagar } from "@/lib/acciones-pago";

export function FormularioPago({ pedidoId }: { pedidoId: string }) {
  const [mensaje, enviar, enviando] = useActionState(pagar.bind(null, pedidoId), "");

  return (
    <form action={enviar} className="mt-8">
      <label htmlFor="email" className="font-semibold">
        Tu email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        required
        className="mt-1 block min-h-12 w-full rounded-lg border border-suave px-3 text-lg"
      />
      <button
        disabled={enviando}
        className="mt-4 min-h-12 w-full rounded-lg bg-hoja px-4 text-lg font-semibold text-white hover:bg-hoja-oscura disabled:opacity-60"
      >
        {enviando ? "Abriendo Mercado Pago…" : "Pagar con Mercado Pago"}
      </button>
      <p role="status" className="mt-2 font-semibold">
        {mensaje}
      </p>
    </form>
  );
}
