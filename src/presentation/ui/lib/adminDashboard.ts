import type { OrderDTO } from "@/core/application/dto/OrderDTO";
import type { PerfumeDTO } from "@/core/application/dto/PerfumeDTO";
import type { OrderStatus } from "@/core/domain/order/OrderStatus";

/**
 * Cifras del resumen del panel, calculadas a partir del catálogo (sin datos de ejemplo).
 * Es una función pura: recibe los perfumes y la fecha actual, y no toca la base de datos.
 */

export type PerfumeHealth = "AGOTADO" | "PARCIAL" | "SIN_FOTO" | "DISPONIBLE";
export type Tone = "red" | "amber" | "blue" | "green";

export interface PerfumeStatus {
  health: PerfumeHealth;
  label: string;
  tone: Tone;
}

export interface WeeklyPoint {
  start: Date;
  label: string;
  count: number;
}

export interface DashboardData {
  total: number;
  byFamily: { key: PerfumeDTO["category"]; label: string; count: number; share: number }[];
  presentations: { total: number; inStock: number };
  withoutPhoto: number;
  soldOut: number;
  partial: number;
  /** Perfumes con alguna alerta (agotado, agotado en parte o sin foto). */
  alerts: PerfumeDTO[];
}

export interface OrderStats {
  thisMonth: number;
  lastMonth: number;
  /** Variación frente al mes anterior (0,12 = +12 %); null si el mes anterior no tuvo pedidos. */
  change: number | null;
  pending: number;
  /** Pedidos por confirmar con más de 48 horas. */
  pendingOld: number;
  paidThisMonthCop: number;
  paidThisMonthCount: number;
  weekly: WeeklyPoint[];
  recent: OrderDTO[];
}

const DAY = 86_400_000;
const FAMILIES: { key: PerfumeDTO["category"]; label: string }[] = [
  { key: "NICHO", label: "Nicho" },
  { key: "DISENADOR", label: "Diseñador" },
  { key: "ARABE", label: "Árabes" },
];
const HEALTH_ORDER: Record<PerfumeHealth, number> = { AGOTADO: 0, PARCIAL: 1, SIN_FOTO: 2, DISPONIBLE: 3 };
const shortDate = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "America/Bogota" });

/** Estado de un perfume para el panel. Agotarse pesa más que no tener foto. */
export function perfumeStatus(p: Pick<PerfumeDTO, "presentations" | "imageUrl">): PerfumeStatus {
  const total = p.presentations.length;
  const out = p.presentations.filter((v) => !v.inStock).length;
  if (total > 0 && out === total) return { health: "AGOTADO", label: "Agotado", tone: "red" };
  if (out > 0) return { health: "PARCIAL", label: `${out} de ${total} agotada${out === 1 ? "" : "s"}`, tone: "amber" };
  if (!p.imageUrl) return { health: "SIN_FOTO", label: "Sin foto", tone: "blue" };
  return { health: "DISPONIBLE", label: "Disponible", tone: "green" };
}

/** Fecha corta en español, sin el punto de la abreviatura: «8 nov». */
export function formatShortDate(date: Date): string {
  return shortDate.format(date).replace(".", "");
}

/** Cuenta fechas en semanas de 7 días que terminan en `now`; la etiqueta es el primer día de cada semana. */
export function weeklyCounts(dates: Date[], now: Date, weeks = 5): WeeklyPoint[] {
  const end = now.getTime();
  return Array.from({ length: weeks }, (_, i) => {
    const from = end - (weeks - i) * 7 * DAY;
    const to = from + 7 * DAY;
    const count = dates.filter((d) => d.getTime() > from && d.getTime() <= to).length;
    return { start: new Date(from), label: formatShortDate(new Date(from + DAY)), count };
  });
}

export const ORDER_STATUS_TONES: Record<OrderStatus, Tone> = {
  NUEVO: "amber",
  PAGO_CONFIRMADO: "blue",
  ENVIADO: "blue",
  ENTREGADO: "green",
  CANCELADO: "red",
};

const monthKey = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: "America/Bogota" });

/** Cifras de ventas del panel. Los meses se cuentan en hora de Colombia; los cancelados no cuentan como pedidos del mes. */
export function buildOrderStats(orders: OrderDTO[], now: Date, weeks = 5): OrderStats {
  const current = monthKey.format(now);
  const previousMonth = new Date(now);
  previousMonth.setUTCDate(1);
  previousMonth.setUTCMonth(previousMonth.getUTCMonth() - 1);
  const previous = monthKey.format(new Date(previousMonth.getTime() + 15 * DAY));
  const active = orders.filter((o) => o.status !== "CANCELADO");
  const inMonth = (o: OrderDTO, key: string) => monthKey.format(new Date(o.createdAt)) === key;
  const thisMonth = active.filter((o) => inMonth(o, current));
  const lastMonth = active.filter((o) => inMonth(o, previous)).length;
  const pending = orders.filter((o) => o.status === "NUEVO");
  const paid = thisMonth.filter((o) => o.paid);

  return {
    thisMonth: thisMonth.length,
    lastMonth,
    change: lastMonth === 0 ? null : (thisMonth.length - lastMonth) / lastMonth,
    pending: pending.length,
    pendingOld: pending.filter((o) => now.getTime() - new Date(o.createdAt).getTime() > 2 * DAY).length,
    paidThisMonthCop: paid.reduce((s, o) => s + o.totalCop, 0),
    paidThisMonthCount: paid.length,
    weekly: weeklyCounts(active.map((o) => new Date(o.createdAt)), now, weeks),
    recent: orders.slice(0, 4),
  };
}

export function buildDashboard(perfumes: PerfumeDTO[]): DashboardData {
  const statuses = new Map(perfumes.map((p) => [p.id, perfumeStatus(p)]));
  const count = (h: PerfumeHealth) => perfumes.filter((p) => statuses.get(p.id)!.health === h).length;
  const total = perfumes.length;

  return {
    total,
    byFamily: FAMILIES.map((f) => {
      const n = perfumes.filter((p) => p.category === f.key).length;
      return { ...f, count: n, share: total === 0 ? 0 : n / total };
    }),
    presentations: {
      total: perfumes.reduce((s, p) => s + p.presentations.length, 0),
      inStock: perfumes.reduce((s, p) => s + p.presentations.filter((v) => v.inStock).length, 0),
    },
    withoutPhoto: perfumes.filter((p) => !p.imageUrl).length,
    soldOut: count("AGOTADO"),
    partial: count("PARCIAL"),
    alerts: perfumes
      .filter((p) => statuses.get(p.id)!.health !== "DISPONIBLE")
      .sort((a, b) => HEALTH_ORDER[statuses.get(a.id)!.health] - HEALTH_ORDER[statuses.get(b.id)!.health] || a.name.localeCompare(b.name, "es")),
  };
}

/** Número con separador de miles colombiano. */
export const formatCount = (n: number) => n.toLocaleString("es-CO");

/** Pesos colombianos: «$ 1.240.000». */
export const formatCop = (n: number) => `$ ${n.toLocaleString("es-CO")}`;

/** Variación con signo y un decimal: «+12,3 %». */
export const formatChange = (change: number) => `${change >= 0 ? "+" : "−"}${Math.abs(change * 100).toLocaleString("es-CO", { maximumFractionDigits: 1 })} %`;

/** Porcentaje redondeado: «48 %». */
export const formatShare = (share: number) => `${Math.round(share * 100)} %`;
