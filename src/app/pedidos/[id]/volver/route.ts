import { redirect } from "next/navigation";
import { verificarOrden } from "@/lib/pagos";
import { buscarPedido, esUuid } from "@/lib/pedidos";

// Adonde vuelve el comprador. No le cree a la dirección: consulta a la API.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pedido = esUuid(id) ? await buscarPedido(id) : null;
  if (!pedido) redirect("/");

  if (pedido.ordenMp) {
    try {
      await verificarOrden(pedido.ordenMp);
    } catch (error) {
      // El webhook lo va a confirmar igual: mostramos el pedido como esté.
      console.error("No se pudo verificar la order", error);
    }
  }
  redirect(`/pedidos/${id}`);
}
