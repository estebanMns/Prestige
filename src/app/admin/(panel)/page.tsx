import Link from "next/link";
import { loadAdminOrders, loadAdminPerfumes } from "@/presentation/server/adminData";
import { buildDashboard, buildOrderStats, formatChange, formatCop, formatCount } from "@/presentation/ui/lib/adminDashboard";
import { AdminIcon } from "@/presentation/ui/components/admin/AdminIcon";
import { AlertsCard, ChartCard, DataNote, FamilyCard, KpiCard, RecentOrdersCard } from "@/presentation/ui/components/admin/dashboard/DashboardParts";

/** Resumen del panel (plantilla de Figma «Resumen de operaciones») con los pedidos y el catálogo reales. */
export default async function DashboardPage() {
  const [perfumes, orders] = await Promise.all([loadAdminPerfumes(), loadAdminOrders()]);
  const now = new Date();
  const catalog = buildDashboard(perfumes);
  const sales = buildOrderStats(orders ?? [], now);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="eyebrow m-0 whitespace-pre text-accent">{"//  PERFUMERÍA PRESTIGE"}</p>
          <h1 className="m-0 text-[30px] leading-[40px] tracking-[-1.6px] text-fg md:text-4xl md:leading-[48px]">Resumen operativo</h1>
          <p className="m-0 text-sm leading-[19px] text-muted">Consulta los pedidos, el catálogo y las alertas de inventario.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {orders && (
            <Link href="/admin/pedidos" className="btn btn-ghost bg-ink-2">
              Ver pedidos
            </Link>
          )}
          <Link href="/admin/perfumes/nuevo" className="btn">
            <AdminIcon name="plus" size={16} />
            Nuevo perfume
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Pedidos del mes"
          value={sales.thisMonth}
          icon="kpi-file"
          iconTone="red"
          detail={
            sales.change === null ? (
              <>Sin pedidos el mes anterior</>
            ) : (
              <>
                <span
                  className={`rounded px-[5px] py-0.5 text-[11px] font-semibold leading-[15px] ${
                    sales.change >= 0 ? "bg-[var(--adm-green-bg)] text-[var(--adm-green)]" : "bg-[var(--adm-red-bg)] text-accent"
                  }`}
                >
                  {formatChange(sales.change)}
                </span>
                vs. mes anterior
              </>
            )
          }
        />
        <KpiCard
          label="Por confirmar pago"
          value={sales.pending}
          icon="kpi-clock"
          iconTone="amber"
          detail={sales.pending === 0 ? "Ninguno pendiente" : `${formatCount(sales.pendingOld)} con más de 48 h`}
        />
        <KpiCard
          label="Ventas confirmadas del mes"
          value={formatCop(sales.paidThisMonthCop)}
          icon="kpi-box"
          iconTone="neutral"
          detail={`${formatCount(sales.paidThisMonthCount)} pedido${sales.paidThisMonthCount === 1 ? "" : "s"} con pago confirmado`}
        />
        <KpiCard
          label="Perfumes con agotados"
          value={catalog.soldOut + catalog.partial}
          icon="kpi-alert"
          iconTone="amber"
          detail={`${formatCount(catalog.soldOut)} agotados, ${formatCount(catalog.partial)} por reponer`}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <ChartCard points={sales.weekly} title="Evolución de pedidos" subtitle="Pedidos recibidos por semana" legend="Recibidos" />
        <FamilyCard families={catalog.byFamily} total={catalog.total} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        {orders ? <RecentOrdersCard orders={sales.recent} /> : <div />}
        <AlertsCard alerts={catalog.alerts} />
      </div>

      <DataNote now={now} />
    </div>
  );
}
