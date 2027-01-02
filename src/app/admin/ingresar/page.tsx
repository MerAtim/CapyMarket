import { Suspense } from "react";
import { ingresar } from "@/lib/acciones-sesion";

type Props = { searchParams: Promise<{ error?: string | string[] }> };

async function Aviso({ searchParams }: Props) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="mt-4 font-semibold text-error">
      {error === "sin_permiso"
        ? "Esa cuenta de GitHub no tiene permiso para administrar la tienda."
        : "No pudimos iniciar sesión. Probá de nuevo."}
    </p>
  );
}

export default function PaginaIngresar({ searchParams }: Props) {
  return (
    <>
      <h1 className="text-3xl font-bold">Administración</h1>
      <p className="mt-2">Solo para quien administra la tienda.</p>
      <Suspense>
        <Aviso searchParams={searchParams} />
      </Suspense>
      <form action={ingresar} className="mt-6">
        <button className="min-h-12 rounded-lg bg-hoja px-6 text-lg font-semibold text-white hover:bg-hoja-oscura">
          Entrar con GitHub
        </button>
      </form>
    </>
  );
}
