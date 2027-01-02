import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FormularioPago } from "@/components/formulario-pago";
import { obtenerComprador } from "@/lib/cookie-comprador";
import { DIAS_DE_DATOS } from "@/lib/entrega";
import { formatearPrecio } from "@/lib/precio";
import { buscarEntrega, buscarPedido, esUuid } from "@/lib/pedidos";

export const metadata: Metadata = { title: "Tu pedido | CapyMarket" };

type Props = { params: Promise<{ id: string }> };

const ESTADOS: Record<string, string> = {
  pendiente: "Reservamos tus productos por una hora. Falta el pago.",
  pagado: "El pago está confirmado.",
  enviado: "Tu pedido está en camino.",
  entregado: "Tu pedido fue entregado.",
  cancelado: "Este pedido se canceló porque no se completó el pago.",
  a_devolver: "Tu pago llegó cuando la reserva ya había vencido. Te vamos a devolver el dinero.",
  devuelto: "Te devolvimos el dinero. Puede tardar unos días en aparecer en tu resumen.",
};

async function Detalle({ params }: Props) {
  const { id } = await params;
  const pedido = esUuid(id) ? await buscarPedido(id) : null;
  if (!pedido) notFound();

  const entrega = await buscarEntrega(id, await obtenerComprador());
  const total = pedido.items.reduce((suma, i) => suma + i.precioCentavos * i.cantidad, 0);

  return (
    <>
      <p className="mt-2">{ESTADOS[pedido.estado]}</p>
      <ul className="mt-6">
        {pedido.items.map((item) => (
          <li
            key={item.nombre}
            className="flex justify-between gap-4 border-b border-borde py-4"
          >
            <span>
              <span className="font-semibold">{item.nombre}</span>
              <span className="block text-suave">
                {item.cantidad} × {formatearPrecio(item.precioCentavos)} {item.unidad}
              </span>
            </span>
            <span className="font-bold tabular-nums">
              {formatearPrecio(item.precioCentavos * item.cantidad)}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-6 flex justify-between text-2xl font-bold">
        <span>Total</span>
        <span className="tabular-nums">{formatearPrecio(total)}</span>
      </p>
      <h2 className="mt-8 text-2xl font-bold">Entrega</h2>
      {entrega ? (
        <address className="mt-2 not-italic wrap-anywhere">
          <span className="font-semibold">{entrega.nombre}</span>
          <span className="block">{entrega.direccion}</span>
          <span className="block">{entrega.telefono}</span>
        </address>
      ) : (
        <p className="mt-2 text-suave">
          Por privacidad, los datos de entrega se ven solo en el navegador donde se hizo la
          compra, y se borran después de {DIAS_DE_DATOS} días.
        </p>
      )}
      {pedido.estado === "pendiente" && <FormularioPago pedidoId={id} />}
      {pedido.estado === "pendiente" && pedido.ordenMp && (
        // <a> y no <Link>: Link precarga, y esta dirección consulta a Mercado Pago.
        <a href={`/pedidos/${id}/volver`} className="mt-4 block w-fit underline">
          Ya pagué, verificar
        </a>
      )}
    </>
  );
}

export default function PaginaPedido({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-bold">Tu pedido</h1>
      <Suspense fallback={<p className="mt-4">Cargando…</p>}>
        <Detalle params={params} />
      </Suspense>
      <Link href="/" className="mt-8 inline-block font-semibold text-hoja underline">
        Volver a la tienda
      </Link>
    </main>
  );
}
