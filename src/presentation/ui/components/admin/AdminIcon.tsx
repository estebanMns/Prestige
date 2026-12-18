import type { CSSProperties } from "react";

/** Iconos de la plantilla de Figma del panel, guardados en /public/admin/icons. */
export type AdminIconName =
  | "arrow"
  | "bell"
  | "breadcrumb-chev"
  | "account-down"
  | "info"
  | "kpi-alert"
  | "kpi-box"
  | "kpi-clock"
  | "kpi-file"
  | "legend-dot"
  | "plus"
  | "row-chev"
  | "shield"
  | "nav-box"
  | "nav-chev"
  | "nav-external"
  | "nav-file"
  | "nav-grid"
  | "nav-layers"
  | "nav-settings"
  | "nav-tag"
  | "nav-users";

const src = (name: AdminIconName) => `/admin/icons/${name}.svg`;

/** El icono tal como viene en el diseño (con su color original). */
export function AdminIcon({ name, size }: { name: AdminIconName; size: number }) {
  // eslint-disable-next-line @next/next/no-img-element -- SVG estático de la plantilla, no necesita optimización
  return <img src={src(name)} alt="" aria-hidden width={size} height={size} className="block flex-none" />;
}

/** El mismo SVG usado como máscara: toma el color del texto (para estados activo / inactivo del menú). */
export function AdminMaskIcon({ name, size = 18, className = "" }: { name: AdminIconName; size?: number; className?: string }) {
  const style = { "--icon": `url(${src(name)})`, "--size": `${size}px` } as CSSProperties;
  return <span aria-hidden className={`adm-icon ${className}`} style={style} />;
}
