import Link from "next/link";
import { notFound } from "next/navigation";
import { NotFoundError } from "@/core/domain/shared/DomainError";
import { Permission, RolePolicy } from "@/core/domain/user/Role";
import { container } from "@/infrastructure/di/Container";
import { requireActor } from "@/presentation/server/session";
import { AdminIcon } from "@/presentation/ui/components/admin/AdminIcon";
import { OrderStatusActions } from "@/presentation/ui/components/admin/orders/OrderStatusActions";
import { ORDER_STATUS_TONES } from "@/presentation/ui/lib/adminDashboard";

const dateTime = new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeStyle: "short", timeZone: "America/Bogota" });

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-3 border-t border-line px-5 py-2.5 text-[13px] leading-[18px]">
      <span className="text-muted">{label}</span>
      <span className="min-w-0 break-words font-medium text-fg">{children}</span>
    </div>
  );
}

/** Detalle de un pedido: productos, cliente, pago y botones para avanzar su estado. */
export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requireActor();
  const order = await container()
    .getOrder.execute({ actor, id })
    .catch((e: unknown) => {
      if (e instanceof NotFoundError) notFound();
      throw e;
    });
  const c = order.customer;
  const whatsapp = `https://wa.me/${c.phone}?text=${encodeURIComponent(`Hola ${c.name.split(" ")[0]}, te escribimos de Perfumería Prestige sobre tu pedido ${order.reference}.`)}`;

  return (
    <div className="flex flex-col gap-5">
      <Link href="/admin/pedidos" className="flex w-fit items-center gap-1.5 text-xs font-semibold text-muted no-underline hover:text-fg">
        ← Todos los pedidos
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="eyebrow m-0 whitespace-pre text-accent">{"//  PEDIDO"}</p>
          <h1 className="m-0 flex flex-wrap items-center gap-3 text-[30px] leading-[40px] tracking-[-1.6px] text-fg md:text-4xl md:leading-[48px]">
            {order.reference}
            <span className={`adm-pill adm-pill-dot adm-pill-${ORDER_STATUS_TONES[order.status]} tracking-normal`}>{order.statusLabel}</span>
          </h1>
          <p className="m-0 text-sm leading-[19px] text-muted">Recibido el {dateTime.format(new Date(order.createdAt))}</p>
        </div>
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-ghost bg-ink-2">
          Escribir al cliente por WhatsApp
          <AdminIcon name="arrow" size={14} />
        </a>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className="adm-card overflow-hidden">
            <div className="px-5 py-4">
              <h2 className="m-0 text-lg font-bold leading-6 tracking-[-0.35px]">Productos</h2>
              <p className="m-0 text-[13px] text-muted">
                {order.itemCount} unidad{order.itemCount === 1 ? "" : "es"} · precios del catálogo al momento de la compra
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[var(--adm-row-head)] text-left text-[11px] font-semibold text-muted">
                    <th className="px-5 py-2 font-semibold">Perfume</th>
                    <th className="px-3 py-2 font-semibold">Presentación</th>
                    <th className="px-3 py-2 text-right font-semibold">Cant.</th>
                    <th className="px-3 py-2 text-right font-semibold">Precio</th>
                    <th className="px-5 py-2 text-right font-semibold">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {order.lines.map((l, i) => (
                    <tr key={i} className="border-t border-line">
                      <td className="px-5 py-2.5">
                        {l.perfumeId ? (
                          <Link href={`/admin/perfumes/${l.perfumeId}`} className="font-semibold text-fg no-underline hover:text-accent">
                            {l.perfumeName}
                          </Link>
                        ) : (
                          <span className="font-semibold">{l.perfumeName}</span>
                        )}
                        <span className="block text-[11px] text-muted">{l.house}</span>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted">
                        {l.ml} ml · {l.typeLabel}
                      </td>
                      <td className="px-3 py-2.5 text-right">{l.quantity}</td>
                      <td className="px-3 py-2.5 text-right text-muted">{l.unitPriceLabel}</td>
                      <td className="px-5 py-2.5 text-right font-semibold">{l.subtotalLabel}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-line bg-[var(--adm-row-head)]">
                    <td colSpan={4} className="px-5 py-3 text-right text-[13px] font-semibold">
                      Total
                    </td>
                    <td className="px-5 py-3 text-right text-base font-extrabold">{order.totalLabel}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {order.notes && (
            <section className="adm-card p-5">
              <h2 className="m-0 mb-1 text-lg font-bold leading-6 tracking-[-0.35px]">Notas del cliente</h2>
              <p className="m-0 whitespace-pre-line text-[13px] text-fg">{order.notes}</p>
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <section className="adm-card flex flex-col gap-3 p-5">
            <div>
              <h2 className="m-0 text-lg font-bold leading-6 tracking-[-0.35px]">Estado del pedido</h2>
              <p className="m-0 text-[13px] text-muted">
                {order.status === "NUEVO"
                  ? "Confirma el pago cuando recibas el comprobante de la transferencia."
                  : order.paid
                    ? "Pago recibido. Actualiza el envío cuando despaches el pedido."
                    : "Pedido cancelado. Puedes reabrirlo si el cliente lo retoma."}
              </p>
            </div>
            <OrderStatusActions orderId={order.id} next={order.nextStatuses} canUpdate={RolePolicy.allows(actor.role, Permission.OrderUpdate)} />
          </section>

          <section className="adm-card overflow-hidden">
            <h2 className="m-0 px-5 py-4 text-lg font-bold leading-6 tracking-[-0.35px]">Pago</h2>
            <Row label="Método">{order.paymentMethodLabel}</Row>
            <Row label="Total">{order.totalLabel}</Row>
            <Row label="Estado">{order.paid ? "Pago confirmado" : order.status === "CANCELADO" ? "No aplica (cancelado)" : "Pendiente de confirmar"}</Row>
          </section>

          <section className="adm-card overflow-hidden">
            <h2 className="m-0 px-5 py-4 text-lg font-bold leading-6 tracking-[-0.35px]">Cliente y entrega</h2>
            <Row label="Nombre">{c.name}</Row>
            <Row label="Teléfono">
              <a href={`tel:+${c.phone}`} className="text-fg no-underline hover:text-accent">
                {c.phoneLabel}
              </a>
            </Row>
            {c.documentId && <Row label="Documento">{c.documentId}</Row>}
            <Row label="Ciudad">{c.city}</Row>
            <Row label="Dirección">{c.address}</Row>
            {c.neighborhood && <Row label="Barrio">{c.neighborhood}</Row>}
          </section>
        </div>
      </div>
    </div>
  );
}
