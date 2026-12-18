"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PerfumeDTO } from "@/core/application/dto/PerfumeDTO";
import { perfumeStatus } from "@/presentation/ui/lib/adminDashboard";
import { useToast } from "../common/Toast";
import { ApiError, api } from "../../lib/ApiClient";

export type FamilyFilter = "TODAS" | PerfumeDTO["category"];

const FAMILIES: { value: FamilyFilter; label: string }[] = [
  { value: "TODAS", label: "Todos" },
  { value: "NICHO", label: "Nicho" },
  { value: "ARABE", label: "Árabes" },
  { value: "DISENADOR", label: "Diseñador" },
];
const PAGE = 100;

/** Quita tildes y mayúsculas para que la búsqueda encuentre "Árabe" escribiendo "arabe". */
const normalize = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

interface Props {
  perfumes: PerfumeDTO[];
  canDelete: boolean;
  initialAlertsOnly?: boolean;
  initialFamily?: FamilyFilter;
}

/**
 * Lista del inventario con búsqueda, filtro por familia y por alertas, edición y borrado (con confirmación en la misma fila).
 * Pinta de a 100 filas: con miles de perfumes, dibujarlos todos de una vez hacía lenta la página.
 */
export function PerfumeTable({ perfumes, canDelete, initialAlertsOnly = false, initialFamily = "TODAS" }: Props) {
  const router = useRouter();
  const toast = useToast((s) => s.show);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState<FamilyFilter>(initialFamily);
  const [alertsOnly, setAlertsOnly] = useState(initialAlertsOnly);
  const [limit, setLimit] = useState(PAGE);

  const search = normalize(query.trim());
  const alertCount = perfumes.filter((p) => perfumeStatus(p).health !== "DISPONIBLE").length;
  const visible = perfumes.filter(
    (p) =>
      (family === "TODAS" || p.category === family) &&
      (!alertsOnly || perfumeStatus(p).health !== "DISPONIBLE") &&
      (search === "" || normalize(`${p.name} ${p.house} ${p.slug}`).includes(search)),
  );
  const shown = visible.slice(0, limit);

  const remove = async (perfume: PerfumeDTO) => {
    if (confirming !== perfume.id) {
      setConfirming(perfume.id);
      return;
    }
    setDeleting(perfume.id);
    try {
      await api.delete(`/api/admin/perfumes/${perfume.id}`);
      toast(`Eliminado: ${perfume.name}`);
      router.refresh();
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "No se pudo eliminar.");
    } finally {
      setDeleting(null);
      setConfirming(null);
    }
  };

  if (perfumes.length === 0) {
    return (
      <div className="adm-card border-dashed p-12 text-center text-muted">
        <h2 className="mb-1 text-2xl text-fg">Aún no hay perfumes</h2>
        Sube el primero con «Nuevo perfume».
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE);
          }}
          placeholder="Buscar por nombre o casa"
          aria-label="Buscar perfume"
          className="input min-w-[240px] flex-1"
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por familia">
          {FAMILIES.map((f) => {
            const count = f.value === "TODAS" ? perfumes.length : perfumes.filter((p) => p.category === f.value).length;
            return (
              <button
                key={f.value}
                type="button"
                aria-pressed={family === f.value}
                onClick={() => {
                  setFamily(f.value);
                  setLimit(PAGE);
                }}
                className={`btn btn-sm ${family === f.value ? "" : "btn-ghost"}`}
              >
                {f.label} <span className="text-xs opacity-70">{count.toLocaleString("es-CO")}</span>
              </button>
            );
          })}
          <button
            type="button"
            aria-pressed={alertsOnly}
            onClick={() => {
              setAlertsOnly((v) => !v);
              setLimit(PAGE);
            }}
            className={`btn btn-sm ${alertsOnly ? "" : "btn-ghost"}`}
          >
            Con alertas <span className="text-xs opacity-70">{alertCount.toLocaleString("es-CO")}</span>
          </button>
        </div>
      </div>

      {visible.length === 0 && (
        <div className="adm-card border-dashed p-8 text-center text-muted">
          {alertsOnly && search === "" ? "No hay alertas: todo el inventario está en orden." : "No hay perfumes con esa búsqueda."}
        </div>
      )}

      {visible.length > 0 && (
        <div className="adm-card overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-[13px]">
            <thead>
              <tr className="bg-[var(--adm-row-head)] text-left text-[11px] font-semibold leading-[15px] text-muted">
                <th className="px-5 py-2 font-semibold">Perfume</th>
                <th className="px-3 py-2 font-semibold">Familia</th>
                <th className="px-3 py-2 font-semibold">Presentaciones</th>
                <th className="px-3 py-2 font-semibold">Estado</th>
                <th className="px-5 py-2 text-right font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => {
                const status = perfumeStatus(p);
                return (
                  <tr key={p.id} className="border-t border-line">
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-3">
                        <span className="h-[52px] w-[46px] flex-none overflow-hidden rounded-md bg-white" style={p.imageUrl ? undefined : { background: p.color }}>
                          {p.imageUrl && (
                            // eslint-disable-next-line @next/next/no-img-element -- foto del perfume desde Supabase Storage
                            <img src={p.imageUrl} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                          )}
                        </span>
                        <span className="min-w-0">
                          <b className="block font-semibold leading-[18px] text-fg">
                            {p.name}
                            {p.featured && <span className="adm-pill adm-pill-red ml-2 align-middle">Destacado</span>}
                          </b>
                          <span className="text-[11px] leading-[15px] text-muted">{p.house}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted">
                      {p.categoryLabel} · {p.genderLabel}
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {p.presentations.map((v) => (
                        <div key={`${v.ml}-${v.type}`} className={v.inStock ? "" : "text-muted line-through"}>
                          {v.ml} ml {v.typeLabel} · {v.priceLabel}
                        </div>
                      ))}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`adm-pill adm-pill-dot adm-pill-${status.tone}`}>{status.label}</span>
                    </td>
                    <td className="px-5 py-2.5">
                      <div className="flex justify-end gap-2">
                        <Link href={`/admin/perfumes/${p.id}`} className="btn btn-ghost btn-sm">
                          Editar
                        </Link>
                        {canDelete && (
                          <button type="button" className="btn btn-danger btn-sm" disabled={deleting === p.id} onClick={() => remove(p)} onBlur={() => setConfirming(null)}>
                            {confirming === p.id ? "¿Eliminar? Toca otra vez" : "Eliminar"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {visible.length > shown.length && (
            <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-xs text-muted">
              <span>
                Mostrando {shown.length.toLocaleString("es-CO")} de {visible.length.toLocaleString("es-CO")}
              </span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLimit((l) => l + PAGE)}>
                Mostrar {Math.min(PAGE, visible.length - shown.length)} más
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
