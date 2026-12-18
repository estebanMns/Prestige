import Link from "next/link";
import { loadAdminPerfumes } from "@/presentation/server/adminData";
import { buildDashboard, formatCount } from "@/presentation/ui/lib/adminDashboard";
import { AdminIcon } from "@/presentation/ui/components/admin/AdminIcon";
import { AlertsCard, ChartCard, DataNote, FamilyCard, KpiCard, RecentCard } from "@/presentation/ui/components/admin/dashboard/DashboardParts";

/** Resumen del panel: estado del catálogo, fotos e inventario, con datos reales. */
export default async function DashboardPage() {
  const perfumes = await loadAdminPerfumes();
  const now = new Date();
  const d = buildDashboard(perfumes, now);
  const outOfStock = d.presentations.total - d.presentations.inStock;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="eyebrow m-0 whitespace-pre text-accent">{"//  PERFUMERÍA PRESTIGE"}</p>
          <h1 className="m-0 text-[30px] leading-[40px] tracking-[-1.6px] text-fg md:text-4xl md:leading-[48px]">Resumen del catálogo</h1>
          <p className="m-0 text-sm leading-[19px] text-muted">Consulta el catálogo, las fotos y las alertas de inventario.</p>
        </div>
        <Link href="/admin/perfumes/nuevo" className="btn">
          <AdminIcon name="plus" size={16} />
          Nuevo perfume
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Presentaciones a la venta"
          value={d.presentations.inStock}
          icon="kpi-file"
          iconTone="red"
          detail={
            outOfStock > 0 ? (
              <>
                <span className="rounded bg-[var(--adm-amber-bg)] px-[5px] py-0.5 text-[11px] font-semibold leading-[15px] text-[var(--adm-amber)]">
                  {formatCount(outOfStock)} agotadas
                </span>
                de {formatCount(d.presentations.total)} en total
              </>
            ) : (
              <>Todas disponibles</>
            )
          }
        />
        <KpiCard
          label="Perfumes sin foto"
          value={d.withoutPhoto}
          icon="kpi-clock"
          iconTone="amber"
          detail={d.withoutPhoto > 0 ? "Súbela desde la ficha del perfume" : "Todos tienen foto"}
        />
        <KpiCard label="Perfumes publicados" value={d.total} icon="kpi-box" iconTone="neutral" detail={`En ${d.byFamily.filter((f) => f.count > 0).length} familias`} />
        <KpiCard
          label="Perfumes con agotados"
          value={d.soldOut + d.partial}
          icon="kpi-alert"
          iconTone="amber"
          detail={`${formatCount(d.soldOut)} agotados, ${formatCount(d.partial)} por reponer`}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <ChartCard points={d.weekly} />
        <FamilyCard families={d.byFamily} total={d.total} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <RecentCard perfumes={d.recent} />
        <AlertsCard alerts={d.alerts} />
      </div>

      <DataNote now={now} />
    </div>
  );
}
