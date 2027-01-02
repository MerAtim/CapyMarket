import { Suspense } from "react";
import { EditarProducto } from "@/components/editar-producto";
import { NavAdmin } from "@/components/nav-admin";
import { exigirAdmin } from "@/lib/admin";
import { liberarVencidos } from "@/lib/pagos";
import { formatearPrecio, precioEditable } from "@/lib/precio";
import { listarProductos } from "@/lib/productos";

async function Productos() {
  await exigirAdmin();
  await liberarVencidos(); // Así el stock no cuenta reservas que ya vencieron.
  const productos = await listarProductos();

  return (
    <ul className="mt-2">
      {productos.map(({ id, nombre, unidad, stock, precioCentavos }) => (
        <li key={id} className="border-b border-borde py-5">
          <h3 className="text-lg font-semibold">{nombre}</h3>
          <p>
            <span className="font-bold tabular-nums">{stock}</span> en stock,{" "}
            <span className="font-bold tabular-nums">{formatearPrecio(precioCentavos)}</span>{" "}
            {unidad}
          </p>
          <EditarProducto id={id} nombre={nombre} precio={precioEditable(precioCentavos)} />
        </li>
      ))}
    </ul>
  );
}

export default function PaginaProductosAdmin() {
  return (
    <>
      <h1 className="text-3xl font-bold">Administración</h1>
      <NavAdmin actual="/admin/productos" />
      <h2 className="mt-6 text-2xl font-bold">Productos</h2>
      <p className="mt-2 text-suave">
        El stock ya descuenta los pedidos reservados. Para cambiarlo, escribí cuántas unidades
        entraron o salieron.
      </p>
      <Suspense fallback={<p className="mt-4">Cargando…</p>}>
        <Productos />
      </Suspense>
    </>
  );
}
