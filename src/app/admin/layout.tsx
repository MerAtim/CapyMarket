import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Administración | CapyMarket",
  robots: { index: false, follow: false },
};

// El permiso no se revisa acá: un layout no vuelve a correr en cada navegación.
export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">{children}</main>;
}
