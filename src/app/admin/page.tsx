import Link from "next/link";
import { Suspense } from "react";
import { NavAdmin } from "@/components/nav-admin";
import { salir } from "@/lib/acciones-sesion";
import { exigirAdmin } from "@/lib/admin";
import { contarADevolver } from "@/lib/devoluciones";
import { formatearFecha } from "@/lib/fecha";
import { liberarVencidos } from "@/lib/pagos";
import { type Estado, ESTADOS, esEstado, listarPedidos } from "@/lib/pedidos-admin";
import { formatearPrecio } from "@/lib/precio";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function direccionDe(estado: Estado | null, pagina = 1) {
  const consulta = new URLSearchParams();
  if (estado) consulta.set("estado", estado);
  if (pagina > 1) consulta.set("pagina", String(pagina));
  return consulta.size > 0 ? `/admin?${consulta}` : "/admin";
}

const enlace = "inline-flex min-h-11 items-center rounded-lg border border-suave px-4 font-semibold";

async function Panel({ searchParams }: Props) {
  const { nombre } = await exigirAdmin();
  const parametros = await searchParams;
  const estado = esEstado(parametros.estado) ? parametros.estado : null;
  const pedida = Number(parametros.pagina);

  await liberarVencidos(); // Así no figura como pendiente un pedido que ya venció.
  const { pedidos, cantidad, pagina, paginas } = await listarPedidos(
    estado,
    Number.isSafeInteger(pedida) ? pedida : 1,
  );
  const aDevolver = await contarADevolver();
  const filtros: [Estado | null, string][] = [
    [null, "Todos"],
    ...(Object.entries(ESTADOS) as [Estado, string][]),
  ];

  return (
    <>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
        <p>Entraste como {nombre}.</p>
        <form action={salir}>
          <button className="min-h-11 underline">Cerrar sesión</button>
        </form>
      </div>

      {aDevolver > 0 && (
        <p className="mt-4 rounded-lg border-2 border-error p-3 font-semibold">
          {aDevolver === 1
            ? "Hay 1 pedido con dinero para devolver."
            : `Hay ${aDevolver} pedidos con dinero para devolver.`}{" "}
          <Link href={direccionDe("a_devolver")} className="text-error underline">
            Ver
          </Link>
        </p>
      )}

      <h2 className="mt-6 text-2xl font-bold">Pedidos</h2>
      <nav aria-label="Filtrar por estado" className="mt-3 flex flex-wrap gap-2">
        {filtros.map(([valor, texto]) => (
          <Link
            key={texto}
            href={direccionDe(valor)}
            aria-current={valor === estado ? "page" : undefined}
            className={`${enlace} aria-[current=page]:border-hoja aria-[current=page]:bg-hoja aria-[current=page]:text-white`}
          >
            {texto}
          </Link>
        ))}
      </nav>

      <p className="mt-4 text-suave">
        {cantidad === 1 ? "1 pedido" : `${cantidad} pedidos`}
        {paginas > 1 && `, página ${pagina} de ${paginas}`}
      </p>
      <ul className="mt-2 border-t border-borde">
        {pedidos.map((pedido) => (
          <li key={pedido.id} className="border-b border-borde">
            <Link
              href={`/admin/pedidos/${pedido.id}`}
              className="flex items-start justify-between gap-4 py-4 hover:bg-borde/40"
            >
              <span className="min-w-0">
                <span className="block font-semibold wrap-anywhere">
                  {pedido.nombre ?? "Sin datos de entrega"}
                </span>
                <span className="block text-suave">{formatearFecha(pedido.creado)}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-bold tabular-nums">
                  {formatearPrecio(pedido.totalCentavos)}
                </span>
                <span className="block">{ESTADOS[pedido.estado]}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {paginas > 1 && (
        <nav aria-label="Páginas" className="mt-6 flex justify-between gap-4">
          {pagina > 1 ? (
            <Link href={direccionDe(estado, pagina - 1)} className={enlace}>
              Más nuevos
            </Link>
          ) : (
            <span />
          )}
          {pagina < paginas && (
            <Link href={direccionDe(estado, pagina + 1)} className={enlace}>
              Más viejos
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export default function PaginaAdmin({ searchParams }: Props) {
  return (
    <>
      <h1 className="text-3xl font-bold">Administración</h1>
      <NavAdmin actual="/admin" />
      <Suspense fallback={<p className="mt-2">Cargando…</p>}>
        <Panel searchParams={searchParams} />
      </Suspense>
    </>
  );
}
