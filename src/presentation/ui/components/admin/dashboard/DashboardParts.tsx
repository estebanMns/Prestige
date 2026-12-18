import Link from "next/link";
import type { OrderDTO } from "@/core/application/dto/OrderDTO";
import type { PerfumeDTO } from "@/core/application/dto/PerfumeDTO";
import { ORDER_STATUS_TONES, formatCount, formatShare, formatShortDate, perfumeStatus, type Tone, type WeeklyPoint } from "@/presentation/ui/lib/adminDashboard";
import { AdminIcon, type AdminIconName } from "../AdminIcon";

/* Piezas del resumen del panel (plantilla de Figma «Resumen de operaciones»), con datos reales del catálogo. */

const ICON_BG: Record<"red" | "amber" | "neutral", string> = {
  red: "bg-[var(--adm-red-bg)]",
  amber: "bg-[var(--adm-amber-bg)]",
  neutral: "bg-ink-3",
};

export function StatusPill({ tone, label, dot = false }: { tone: Tone; label: string; dot?: boolean }) {
  return <span className={`adm-pill adm-pill-${tone} ${dot ? "adm-pill-dot" : ""}`}>{label}</span>;
}

/** Título y subtítulo de cada módulo. */
function ModuleTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-[3px]">
      <h2 className="m-0 text-lg font-bold leading-6 tracking-[-0.35px] text-fg">{title}</h2>
      <p className="m-0 text-[13px] leading-[18px] text-muted">{subtitle}</p>
    </div>
  );
}

function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex w-fit items-center gap-1.5 text-xs font-semibold leading-4 text-accent no-underline hover:underline">
      {children}
      <AdminIcon name="arrow" size={14} />
    </Link>
  );
}

export function KpiCard({
  label,
  value,
  detail,
  icon,
  iconTone,
}: {
  label: string;
  value: number | string;
  detail: React.ReactNode;
  icon: AdminIconName;
  iconTone: keyof typeof ICON_BG;
}) {
  return (
    <div className="adm-card flex min-w-0 flex-col gap-1.5 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 text-[13px] font-semibold leading-[18px] text-muted">{label}</p>
        <span className={`flex items-center rounded-[7px] p-[7px] ${ICON_BG[iconTone]}`}>
          <AdminIcon name={icon} size={17} />
        </span>
      </div>
      <p className="m-0 text-[32px] font-extrabold leading-[43px] tracking-[-1px] text-fg">{typeof value === "number" ? formatCount(value) : value}</p>
      <div className="flex items-center gap-1.5 text-xs leading-4 text-muted">{detail}</div>
    </div>
  );
}

/** Escala «redonda» para el eje Y: 4 tramos iguales (0–40, 0–8, 0–2.000…). */
function niceMax(max: number): number {
  if (max <= 4) return 4;
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough)!;
  return step * 4;
}

/** Línea con área: perfumes actualizados por semana. Medidas del diseño: lienzo de 648 × 150, guías punteadas. */
export function WeeklyChart({ points }: { points: WeeklyPoint[] }) {
  const W = 648;
  const TOP = 8;
  const BOTTOM = 142;
  const PAD = 26;
  const max = niceMax(Math.max(0, ...points.map((p) => p.count)));
  const ticks = [4, 3, 2, 1, 0].map((i) => (max / 4) * i);
  const plotted = points.map((p, i) => ({
    ...p,
    x: PAD + (i * (W - PAD * 2)) / Math.max(points.length - 1, 1),
    y: BOTTOM - (p.count / max) * (BOTTOM - TOP),
  }));
  const line = plotted.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ");
  const area = `${line} V${BOTTOM} H${plotted[0]?.x ?? PAD} Z`;
  const total = points.reduce((s, p) => s + p.count, 0);

  return (
    <div className="flex w-full gap-2" role="img" aria-label={`Por semana: ${points.map((p) => `${p.label}, ${p.count}`).join("; ")}`}>
      <div className="flex h-[150px] w-7 flex-none flex-col justify-between text-right text-[11px] font-medium leading-[15px] text-muted">
        {ticks.map((t) => (
          <span key={t}>{formatCount(Math.round(t))}</span>
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="relative h-[150px] w-full">
          <svg viewBox={`0 0 ${W} 150`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <defs>
              <linearGradient id="adm-area" x1="0" y1={TOP} x2="0" y2={BOTTOM} gradientUnits="userSpaceOnUse">
                <stop stopColor="#F2B5AF" stopOpacity="0.55" />
                <stop offset="1" stopColor="#FBE8E6" stopOpacity="0.35" />
              </linearGradient>
            </defs>
            {[8, 41.5, 75, 108.5, 142].map((y) => (
              <line key={y} x1="0" x2={W} y1={y} y2={y} stroke="#E8E4DF" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
            ))}
            {total > 0 && (
              <>
                <path d={area} fill="url(#adm-area)" />
                <path d={line} fill="none" stroke="#B92221" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </>
            )}
          </svg>
          {/* Puntos en HTML para que sigan siendo círculos aunque el gráfico se estire a lo ancho. */}
          {total > 0 &&
            plotted.map((p) => (
              <span
                key={p.label}
                title={`${p.label}: ${formatCount(p.count)}`}
                className="absolute size-[7.2px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent bg-white"
                style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / 150) * 100}%` }}
              />
            ))}
          {total === 0 && (
            <p className="absolute inset-0 m-0 grid place-items-center text-[13px] text-muted">Sin datos en las últimas semanas.</p>
          )}
        </div>
        <div className="flex justify-between px-3 text-[11px] font-medium leading-[15px] text-muted">
          {points.map((p) => (
            <span key={p.label}>{p.label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ChartCard({ points, title, subtitle, legend }: { points: WeeklyPoint[]; title: string; subtitle: string; legend: string }) {
  return (
    <section className="adm-card flex min-w-0 flex-col gap-3.5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ModuleTitle title={title} subtitle={subtitle} />
        <span className="flex items-center gap-[7px] text-xs font-medium leading-4 text-muted">
          <AdminIcon name="legend-dot" size={8} />
          {legend}
        </span>
      </div>
      <WeeklyChart points={points} />
    </section>
  );
}

const FAMILY_COLORS = ["bg-[#b92221]", "bg-[#c87059]", "bg-[#8c7164]"];

export function FamilyCard({ families, total }: { families: { key: string; label: string; count: number; share: number }[]; total: number }) {
  return (
    <section className="adm-card flex min-w-0 flex-col gap-[17px] p-5">
      <ModuleTitle title="Perfumes por familia" subtitle={`Distribución de los ${formatCount(total)} perfumes del catálogo`} />
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {families.map((f, i) => (
          <li key={f.key} className="flex flex-col gap-1.5">
            <Link href={`/admin/perfumes?familia=${f.key}`} className="flex items-center justify-between text-fg no-underline hover:text-accent">
              <span className="text-[13px] font-semibold leading-[18px]">{f.label}</span>
              <span className="whitespace-pre text-xs font-medium leading-4 text-muted">{`${formatCount(f.count)}  ·  ${formatShare(f.share)}`}</span>
            </Link>
            <div className="h-[5px] w-full overflow-hidden rounded-[3px] bg-ink-3">
              <div className={`h-full rounded-[3px] ${FAMILY_COLORS[i % FAMILY_COLORS.length]}`} style={{ width: `${f.share * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const fullDate = new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeZone: "America/Bogota" });
const COLS = "grid grid-cols-[88px_minmax(130px,1fr)_minmax(170px,1.3fr)_146px_64px_20px] items-center gap-2 px-5";

/** Pedidos recientes (plantilla de Figma «Cotizaciones recientes»). */
export function RecentOrdersCard({ orders }: { orders: OrderDTO[] }) {
  return (
    <section className="adm-card flex min-w-0 flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <ModuleTitle title="Pedidos recientes" subtitle="Últimos pedidos enviados por WhatsApp" />
        <MoreLink href="/admin/pedidos">Ver todos</MoreLink>
      </div>
      {orders.length === 0 ? (
        <p className="m-0 border-t border-line px-5 py-6 text-[13px] text-muted">
          Aún no hay pedidos. Aparecerán aquí en cuanto un cliente envíe su pedido desde la tienda.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            <div className={`${COLS} bg-[var(--adm-row-head)] py-2 text-[11px] font-semibold leading-[15px] text-muted`}>
              <span>Pedido</span>
              <span>Cliente</span>
              <span>Productos</span>
              <span>Estado</span>
              <span>Fecha</span>
              <span />
            </div>
            {orders.map((o) => <OrderRow key={o.id} order={o} />)}
          </div>
        </div>
      )}
    </section>
  );
}

function OrderRow({ order: o }: { order: OrderDTO }) {
  const first = o.lines[0];
  return (
    <Link href={`/admin/pedidos/${o.id}`} className={`${COLS} border-t border-line py-[11px] text-fg no-underline transition-colors hover:bg-[var(--adm-row-head)]`}>
      <span className="truncate text-xs font-semibold leading-4 text-accent">{o.reference}</span>
      <span className="truncate text-[13px] font-medium leading-[18px]">{o.customer.name}</span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-xs font-semibold leading-4">
          {first ? `${first.perfumeName} · ${first.ml} ml` : "Sin productos"}
          {o.lines.length > 1 && <span className="font-normal text-muted"> y {o.lines.length - 1} más</span>}
        </span>
        <span className="truncate text-[11px] leading-[15px] text-muted">
          {o.itemCount} unidad{o.itemCount === 1 ? "" : "es"} · {o.totalLabel}
        </span>
      </span>
      <span>
        <StatusPill tone={ORDER_STATUS_TONES[o.status]} label={o.statusLabel} dot />
      </span>
      <span className="text-xs leading-4 text-muted" title={fullDate.format(new Date(o.createdAt))}>
        {formatShortDate(new Date(o.createdAt))}
      </span>
      <AdminIcon name="row-chev" size={14} />
    </Link>
  );
}

export function AlertsCard({ alerts }: { alerts: PerfumeDTO[] }) {
  const shown = alerts.slice(0, 3);
  return (
    <section className="adm-card flex min-w-0 flex-col overflow-hidden">
      <div className="px-5 py-4">
        <ModuleTitle title="Alertas de inventario" subtitle="Perfumes para reponer o completar" />
      </div>
      {shown.length === 0 && (
        <p className="m-0 border-t border-line px-5 py-6 text-[13px] text-muted">Todo en orden: no hay perfumes agotados ni sin foto.</p>
      )}
      {shown.length > 0 && (
        <ul className="m-0 list-none p-0">
          {shown.map((p) => {
            const status = perfumeStatus(p);
            return (
              <li key={p.id} className="border-t border-line">
                <Link href={`/admin/perfumes/${p.id}`} className="flex items-center gap-2.5 px-5 py-2 text-fg no-underline hover:bg-[var(--adm-row-head)]">
                  <span className="h-10 w-[46px] flex-none overflow-hidden rounded-md bg-white" style={p.imageUrl ? undefined : { background: p.color }}>
                    {p.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element -- foto del perfume desde Supabase Storage
                      <img src={p.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
                    )}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[13px] font-semibold leading-[18px]">{p.name}</span>
                    <span className="truncate text-[11px] leading-[15px] text-muted">
                      {p.categoryLabel} · {p.house}
                    </span>
                  </span>
                  <StatusPill tone={status.tone} label={status.label} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-auto border-t border-line px-5 py-3">
        <MoreLink href="/admin/perfumes?alertas=1">
          {alerts.length > 0 ? `Ver las ${formatCount(alerts.length)} alertas` : "Ver el inventario"}
        </MoreLink>
      </div>
    </section>
  );
}

export function DataNote({ now }: { now: Date }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium leading-[15px] text-muted">
      <span className="flex items-center gap-1.5">
        <AdminIcon name="info" size={13} />
        Datos en tiempo real · {fullDate.format(now)}
      </span>
      <span>PRESTIGE / Administración</span>
    </div>
  );
}
