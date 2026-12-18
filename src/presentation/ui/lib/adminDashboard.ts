import type { PerfumeDTO } from "@/core/application/dto/PerfumeDTO";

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
  weekly: WeeklyPoint[];
  recent: PerfumeDTO[];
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

export function buildDashboard(perfumes: PerfumeDTO[], now: Date, weeks = 5): DashboardData {
  const statuses = new Map(perfumes.map((p) => [p.id, perfumeStatus(p)]));
  const count = (h: PerfumeHealth) => perfumes.filter((p) => statuses.get(p.id)!.health === h).length;
  const total = perfumes.length;

  // Semanas de 7 días que terminan hoy; la última incluye el momento actual.
  const end = now.getTime();
  const weekly: WeeklyPoint[] = Array.from({ length: weeks }, (_, i) => {
    const start = new Date(end - (weeks - i) * 7 * DAY);
    const from = start.getTime();
    const to = from + 7 * DAY;
    const n = perfumes.filter((p) => {
      const t = new Date(p.updatedAt).getTime();
      return t > from && t <= to;
    }).length;
    return { start, label: formatShortDate(new Date(from + DAY)), count: n };
  });

  const byUpdate = (a: PerfumeDTO, b: PerfumeDTO) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime() || a.name.localeCompare(b.name, "es");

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
    weekly,
    recent: [...perfumes].sort(byUpdate).slice(0, 5),
  };
}

/** Número con separador de miles colombiano. */
export const formatCount = (n: number) => n.toLocaleString("es-CO");

/** Porcentaje redondeado: «48 %». */
export const formatShare = (share: number) => `${Math.round(share * 100)} %`;
