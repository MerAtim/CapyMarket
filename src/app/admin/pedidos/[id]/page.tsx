import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { avanzar, devolver } from "@/lib/acciones-admin";
import { exigirAdmin } from "@/lib/admin";
import { formatearFecha } from "@/lib/fecha";
import { esUuid } from "@/lib/pedidos";
import { buscarDetalle, ESTADOS, esEstado, siguienteDe } from "@/lib/pedidos-admin";
import { formatearPrecio } from "@/lib/precio";

type Props = { params: Promise<{ id: string }> };

async function Detalle({ params }: Props) {
  await exigirAdmin();
  const { id } = await params;
  const pedido = esUuid(id) ? await buscarDetalle(id) : null;
  if (!pedido) notFound();

  const { entrega, estado, items, ordenMp } = pedido;
  const total = items.reduce((suma, i) => suma + i.precioCentavos * i.cantidad, 0);

  const siguiente = siguienteDe(estado);
  let paso = null;
  if (siguiente) {
    paso = {
      texto: `Marcar como ${siguiente}`,
      pregunta: `¿Marcar como ${siguiente}? No se puede deshacer.`,
      accion: avanzar.bind(null, id, estado),
    };
  } else if (estado === "a_devolver") {
    paso = {
      texto: "Devolver el dinero",
      pregunta: `¿Devolver ${formatearPrecio(total)}? No se puede deshacer.`,
      accion: devolver.bind(null, id),
    };
  }

  return (
    <>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
        <dt className="text-suave">Estado</dt>
        <dd className="font-semibold">{esEstado(estado) ? ESTADOS[estado] : estado}</dd>
        <dt className="text-suave">Fecha</dt>
        <dd>{formatearFecha(pedido.creado)}</dd>
        <dt className="text-suave">Número</dt>
        <dd className="wrap-anywhere">{id}</dd>
        {ordenMp && (
          <>
            <dt className="text-suave">Mercado Pago</dt>
            <dd className="wrap-anywhere">{ordenMp}</dd>
          </>
        )}
      </dl>
      {estado === "a_devolver" && (
        <p className="mt-4">El pago llegó cuando la reserva ya había vencido.</p>
      )}
      <BotonConfirmar paso={paso} />

      <h2 className="mt-8 text-2xl font-bold">Entrega</h2>
      {entrega ? (
        <address className="mt-2 not-italic wrap-anywhere">
          <span className="font-semibold">{entrega.nombre}</span>
          <span className="block">{entrega.direccion}</span>
          <span className="block">{entrega.telefono}</span>
        </address>
      ) : (
        <p className="mt-2 text-suave">No hay datos: se borraron o el pedido no los tenía.</p>
      )}

      <h2 className="mt-8 text-2xl font-bold">Productos</h2>
      <ul>
        {items.map((item) => (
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
    </>
  );
}

export default function PaginaPedidoAdmin({ params }: Props) {
  return (
    <>
      <Link href="/admin" className="font-semibold text-hoja underline">
        Volver a los pedidos
      </Link>
      <h1 className="mt-4 text-3xl font-bold">Pedido</h1>
      <Suspense fallback={<p className="mt-4">Cargando…</p>}>
        <Detalle params={params} />
      </Suspense>
    </>
  );
}
