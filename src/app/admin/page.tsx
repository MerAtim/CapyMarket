import { Suspense } from "react";
import { salir } from "@/lib/acciones-sesion";
import { exigirAdmin } from "@/lib/admin";

async function Panel() {
  const { nombre } = await exigirAdmin();

  return (
    <>
      <p className="mt-2">Entraste como {nombre}.</p>
      <form action={salir} className="mt-6">
        <button className="min-h-11 rounded-lg border border-suave px-4 font-semibold">
          Cerrar sesión
        </button>
      </form>
    </>
  );
}

export default function PaginaAdmin() {
  return (
    <>
      <h1 className="text-3xl font-bold">Administración</h1>
      <Suspense fallback={<p className="mt-2">Cargando…</p>}>
        <Panel />
      </Suspense>
    </>
  );
}
