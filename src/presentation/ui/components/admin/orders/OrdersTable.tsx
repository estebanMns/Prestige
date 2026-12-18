"use client";

import Link from "next/link";
import { useState } from "react";
import type { OrderDTO } from "@/core/application/dto/OrderDTO";
import { ORDER_STATUS_LABELS, ORDER_STATUSES, type OrderStatus } from "@/core/domain/order/OrderStatus";
import { ORDER_STATUS_TONES, formatShortDate } from "../../../lib/adminDashboard";
import { AdminIcon } from "../AdminIcon";

export type StatusFilter = "TODOS" | OrderStatus;

const normalize = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const time = new Intl.DateTimeFormat("es-CO", { hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" });
const COLS = "grid grid-cols-[96px_minmax(150px,1.1fr)_minmax(180px,1.4fr)_110px_120px_146px_70px_20px] items-center gap-2 px-5";

/** Lista de pedidos con búsqueda y filtro por estado. Cada fila abre el detalle del pedido. */
export function OrdersTable({ orders, initialStatus = "TODOS" }: { orders: OrderDTO[]; initialStatus?: StatusFilter }) {
  const [status, setStatus] = useState<StatusFilter>(initialStatus);
  const [query, setQuery] = useState("");
  const search = normalize(query.trim());
  const visible = orders.filter(
    (o) =>
      (status === "TODOS" || o.status === status) &&
      (search === "" ||
        normalize(`${o.reference} ${o.customer.name} ${o.customer.phone} ${o.customer.city} ${o.lines.map((l) => l.perfumeName).join(" ")}`).includes(search)),
  );
  const filters: { value: StatusFilter; label: string }[] = [{ value: "TODOS", label: "Todos" }, ...ORDER_STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_LABELS[s] }))];

  if (orders.length === 0) {
    return (
      <div className="adm-card border-dashed p-12 text-center text-muted">
        <h2 className="mb-1 text-xl text-fg">Aún no hay pedidos</h2>
        Cuando un cliente envíe su pedido desde la tienda, aparecerá aquí para que confirmes el pago y el envío.
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por pedido, cliente, teléfono, ciudad o perfume"
          aria-label="Buscar pedido"
          className="input min-w-[260px] flex-1"
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
          {filters.map((f) => {
            const count = f.value === "TODOS" ? orders.length : orders.filter((o) => o.status === f.value).length;
            return (
              <button key={f.value} type="button" aria-pressed={status === f.value} onClick={() => setStatus(f.value)} className={`btn btn-sm ${status === f.value ? "" : "btn-ghost"}`}>
                {f.label} <span className="text-xs opacity-70">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="adm-card border-dashed p-8 text-center text-muted">No hay pedidos con ese filtro.</div>
      ) : (
        <div className="adm-card overflow-x-auto">
          <div className="min-w-[1000px]">
            <div className={`${COLS} bg-[var(--adm-row-head)] py-2 text-[11px] font-semibold leading-[15px] text-muted`}>
              <span>Pedido</span>
              <span>Cliente</span>
              <span>Productos</span>
              <span>Total</span>
              <span>Pago</span>
              <span>Estado</span>
              <span>Fecha</span>
              <span />
            </div>
            {visible.map((o) => {
              const first = o.lines[0];
              const created = new Date(o.createdAt);
              return (
                <Link
                  key={o.id}
                  href={`/admin/pedidos/${o.id}`}
                  className={`${COLS} border-t border-line py-[11px] text-fg no-underline transition-colors hover:bg-[var(--adm-row-head)]`}
                >
                  <span className="truncate text-xs font-semibold leading-4 text-accent">{o.reference}</span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-[13px] font-medium leading-[18px]">{o.customer.name}</span>
                    <span className="truncate text-[11px] leading-[15px] text-muted">{o.customer.city}</span>
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-xs font-semibold leading-4">
                      {first ? `${first.perfumeName} · ${first.ml} ml` : "Sin productos"}
                      {o.lines.length > 1 && <span className="font-normal text-muted"> y {o.lines.length - 1} más</span>}
                    </span>
                    <span className="truncate text-[11px] leading-[15px] text-muted">
                      {o.itemCount} unidad{o.itemCount === 1 ? "" : "es"}
                    </span>
                  </span>
                  <span className="text-[13px] font-semibold leading-[18px]">{o.totalLabel}</span>
                  <span className="truncate text-xs leading-4 text-muted">{o.paymentMethodLabel}</span>
                  <span>
                    <span className={`adm-pill adm-pill-dot adm-pill-${ORDER_STATUS_TONES[o.status]}`}>{o.statusLabel}</span>
                  </span>
                  <span className="flex flex-col text-xs leading-4 text-muted">
                    {formatShortDate(created)}
                    <span className="text-[11px]">{time.format(created)}</span>
                  </span>
                  <AdminIcon name="row-chev" size={14} />
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
