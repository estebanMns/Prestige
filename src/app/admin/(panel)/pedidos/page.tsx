import { redirect } from "next/navigation";
import { ORDER_STATUSES } from "@/core/domain/order/OrderStatus";
import { loadAdminOrders } from "@/presentation/server/adminData";
import { OrdersTable, type StatusFilter } from "@/presentation/ui/components/admin/orders/OrdersTable";
import { formatCount } from "@/presentation/ui/lib/adminDashboard";

/** Pedidos recibidos por la tienda. Con ?estado=NUEVO abre filtrado por estado. */
export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado } = await searchParams;
  const orders = await loadAdminOrders();
  if (!orders) redirect("/admin");
  const initial = (ORDER_STATUSES as readonly string[]).includes(estado ?? "") ? (estado as StatusFilter) : "TODOS";
  const pending = orders.filter((o) => o.status === "NUEVO").length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <p className="eyebrow m-0 whitespace-pre text-accent">{"//  VENTAS"}</p>
        <h1 className="m-0 text-[30px] leading-[40px] tracking-[-1.6px] text-fg md:text-4xl md:leading-[48px]">Pedidos</h1>
        <p className="m-0 text-sm leading-[19px] text-muted">
          {pending > 0
            ? `${formatCount(pending)} por confirmar pago. Revisa el comprobante en WhatsApp y confírmalo en el pedido.`
            : "Los pedidos que los clientes envían por WhatsApp. Confirma el pago y el envío de cada uno."}
        </p>
      </div>
      <OrdersTable key={initial} orders={orders} initialStatus={initial} />
    </div>
  );
}
