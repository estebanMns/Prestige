"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { AdminMaskIcon, type AdminIconName } from "./AdminIcon";

export interface AdminNavLink {
  href: string;
  label: string;
  icon: AdminIconName;
  badge?: number;
}

export interface AdminNavGroup {
  title: string;
  links: AdminNavLink[];
}

/** Un enlace está activo si coincide la ruta y, cuando el enlace lleva filtros (?alertas=1), también esos filtros. */
function isActive(href: string, pathname: string, params: URLSearchParams): boolean {
  const [path, query] = href.split("?");
  if (path !== pathname) return false;
  const wanted = new URLSearchParams(query ?? "");
  if ([...wanted.keys()].length === 0) return [...params.keys()].length === 0;
  return [...wanted.entries()].every(([k, v]) => params.get(k) === v);
}

/** Barra lateral oscura del panel (plantilla de Figma «Navegación lateral»). */
export function AdminSidebar({ groups }: { groups: AdminNavGroup[] }) {
  const pathname = usePathname();
  const params = useSearchParams();

  return (
    <aside className="flex flex-col justify-between gap-6 bg-[var(--adm-side)] px-4 py-6 md:sticky md:top-0 md:h-dvh md:overflow-y-auto">
      <div className="flex flex-col gap-6">
        <Link href="/admin" className="flex flex-col gap-1 px-2.5 py-[7px] no-underline">
          <span className="flex items-center gap-1.5 font-extrabold">
            <span className="text-[22px] leading-[30px] tracking-[-1.5px] text-[#fa634b]">{"//"}</span>
            <span className="text-[21px] leading-[28px] tracking-[-0.9px] text-white">PRESTIGE</span>
          </span>
          <span className="text-xs font-medium leading-4 text-[var(--adm-side-muted)]">Panel de la perfumería</span>
        </Link>

        <nav aria-label="Panel" className="flex flex-col gap-6">
          {groups.map((group) => (
            <div key={group.title} className="flex flex-col gap-1">
              <p className="m-0 text-[10px] font-bold uppercase leading-[14px] tracking-[1.1px] text-[var(--adm-side-muted)]">{group.title}</p>
              <ul className="m-0 flex list-none flex-col gap-[3px] p-0">
                {group.links.map((link) => {
                  const active = isActive(link.href, pathname, params);
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-2.5 rounded-[7px] p-2.5 text-[13px] leading-[18px] no-underline transition-colors ${
                          active
                            ? "bg-[var(--adm-side-active-bg)] font-semibold text-[var(--adm-side-active)]"
                            : "font-medium text-[var(--adm-side-text)] hover:bg-white/5"
                        }`}
                      >
                        <AdminMaskIcon
                          name={link.icon}
                          className={active ? "text-[var(--adm-side-active-icon)]" : "text-[var(--adm-side-icon)]"}
                        />
                        <span className="min-w-0 flex-1 truncate">{link.label}</span>
                        {link.badge !== undefined && link.badge > 0 && (
                          <span className="rounded-[5px] bg-[var(--adm-side-badge)] px-1.5 py-px text-[11px] font-semibold leading-[15px] text-[var(--adm-side-badge-text)]">
                            {link.badge.toLocaleString("es-CO")}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="h-px w-full bg-[var(--adm-side-line)]" />
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-2.5 rounded-[7px] p-2.5 text-[13px] font-medium leading-[18px] text-[var(--adm-side-text)] no-underline transition-colors hover:bg-white/5"
        >
          <AdminMaskIcon name="nav-external" className="text-[var(--adm-side-icon)]" />
          <span className="flex-1">Ver tienda</span>
          <AdminMaskIcon name="nav-chev" size={14} className="text-[var(--adm-side-icon)]" />
        </Link>
      </div>
    </aside>
  );
}
