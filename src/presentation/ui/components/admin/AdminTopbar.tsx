"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { AdminIcon } from "./AdminIcon";
import { LogoutButton } from "./LogoutButton";

/** Nombre de la sección actual para la ruta de navegación («Administración › …»). */
function sectionName(pathname: string, params: URLSearchParams): string {
  if (pathname === "/admin") return "Resumen";
  if (pathname === "/admin/perfumes") return params.get("alertas") === "1" ? "Inventario" : "Perfumes";
  if (pathname === "/admin/perfumes/nuevo") return "Nuevo perfume";
  if (pathname.startsWith("/admin/perfumes/")) return "Editar perfume";
  if (pathname === "/admin/pedidos") return "Pedidos";
  if (pathname.startsWith("/admin/pedidos/")) return "Detalle del pedido";
  if (pathname === "/admin/ajustes") return "Datos de la tienda";
  if (pathname === "/admin/seguridad") return "Seguridad";
  return "Panel";
}

/** Barra superior del área de trabajo (plantilla de Figma «Barra superior»). */
export function AdminTopbar({ roleLabel, email, alerts, totpEnabled }: { roleLabel: string; email: string; alerts: number; totpEnabled: boolean }) {
  const pathname = usePathname();
  const params = useSearchParams();

  return (
    <header className="flex items-center justify-between gap-4 border-b border-line bg-ink-2 px-5 py-3 md:px-8">
      <nav aria-label="Ruta" className="flex min-w-0 items-center gap-[9px] text-[13px] leading-[18px]">
        <Link href="/admin" className="font-medium text-muted no-underline hover:text-fg">
          Administración
        </Link>
        <AdminIcon name="breadcrumb-chev" size={13} />
        <span className="truncate font-semibold text-fg" aria-current="page">
          {sectionName(pathname, params)}
        </span>
      </nav>

      <div className="flex items-center gap-3.5">
        <Link
          href="/admin/perfumes?alertas=1"
          className="relative flex items-center rounded-lg border border-line bg-ink-2 px-3 py-2.5 transition-colors hover:border-[var(--line-strong)]"
          aria-label={alerts > 0 ? `${alerts} alertas de inventario` : "Sin alertas de inventario"}
          title="Alertas de inventario"
        >
          <AdminIcon name="bell" size={16} />
          {alerts > 0 && <span className="absolute right-2 top-2 size-[7px] rounded-full bg-accent ring-2 ring-white" />}
        </Link>

        <details className="relative">
          <summary className="flex cursor-pointer list-none items-center gap-[9px] [&::-webkit-details-marker]:hidden">
            <span className="flex items-center rounded-[7px] bg-ink p-2">
              <AdminIcon name="shield" size={17} />
            </span>
            <span className="hidden flex-col sm:flex">
              <span className="text-[13px] font-semibold leading-[18px] text-fg">{roleLabel}</span>
              <span className="max-w-[180px] truncate text-[11px] leading-[15px] text-muted">{email}</span>
            </span>
            <AdminIcon name="account-down" size={14} />
          </summary>
          <div className="adm-card absolute right-0 top-[calc(100%+8px)] z-30 grid w-56 gap-1 p-2 shadow-[0_12px_32px_-12px_rgba(23,23,21,.25)]">
            <p className="m-0 truncate px-2 pb-1 pt-0.5 text-xs text-muted sm:hidden">{email}</p>
            <p className="m-0 px-2 pb-1 pt-0.5">
              <span className={`adm-pill adm-pill-dot ${totpEnabled ? "adm-pill-green" : "adm-pill-amber"}`}>
                {totpEnabled ? "Verificación en dos pasos activa" : "Verificación en dos pasos pendiente"}
              </span>
            </p>
            <Link href="/admin/seguridad" className="rounded-md px-2 py-2 text-[13px] font-medium text-fg no-underline hover:bg-ink">
              Seguridad de la cuenta
            </Link>
            <div className="px-1 pt-1">
              <LogoutButton />
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}
