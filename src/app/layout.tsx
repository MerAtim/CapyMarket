import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque";
import { Encabezado } from "@/components/encabezado";
import "./globals.css";

export const metadata: Metadata = {
  title: "CapyMarket",
  description: "Tienda de fruta, frutos secos y huevos.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <body>
        <Encabezado />
        {children}
      </body>
    </html>
  );
}
