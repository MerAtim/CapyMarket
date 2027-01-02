import Link from "next/link";

const SECCIONES = [
  ["/admin", "Pedidos"],
  ["/admin/productos", "Productos"],
] as const;

export function NavAdmin({ actual }: { actual: (typeof SECCIONES)[number][0] }) {
  return (
    <nav aria-label="Administración" className="mt-4 flex gap-6 border-b border-borde">
      {SECCIONES.map(([direccion, texto]) => (
        <Link
          key={direccion}
          href={direccion}
          aria-current={direccion === actual ? "page" : undefined}
          className="inline-flex min-h-11 items-center border-b-4 border-transparent text-lg font-semibold aria-[current=page]:border-hoja"
        >
          {texto}
        </Link>
      ))}
    </nav>
  );
}
