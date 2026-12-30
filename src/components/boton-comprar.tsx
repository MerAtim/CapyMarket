"use client";

import { useActionState } from "react";
import { comprar } from "@/lib/acciones-pedido";

type Props = { pedidoId: string; totalVisto: number };

export function BotonComprar({ pedidoId, totalVisto }: Props) {
  const [mensaje, confirmar, enviando] = useActionState(
    () => comprar(pedidoId, totalVisto),
    "",
  );

  return (
    <form action={confirmar} className="mt-6">
      <button
        disabled={enviando}
        className="min-h-12 w-full rounded-lg bg-hoja px-4 text-lg font-semibold text-white hover:bg-hoja-oscura disabled:opacity-60"
      >
        {enviando ? "Confirmando…" : "Confirmar pedido"}
      </button>
      <p role="status" className="mt-2 font-semibold">
        {mensaje}
      </p>
    </form>
  );
}
