"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { OrderDTO } from "@/core/application/dto/OrderDTO";
import { ORDER_STATUS_ACTIONS, type OrderStatus } from "@/core/domain/order/OrderStatus";
import { useToast } from "../../common/Toast";
import { ApiError, api } from "../../../lib/ApiClient";

/**
 * Botones para avanzar el pedido. Cancelar pide un segundo toque para evitar errores.
 * El servidor vuelve a validar el cambio: un estado que no corresponde se rechaza.
 */
export function OrderStatusActions({ orderId, next, canUpdate }: { orderId: string; next: OrderStatus[]; canUpdate: boolean }) {
  const router = useRouter();
  const toast = useToast((s) => s.show);
  const [busy, setBusy] = useState<OrderStatus | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (!canUpdate) return <p className="m-0 text-[13px] text-muted">Tu rol puede ver el pedido, pero no cambiar su estado.</p>;
  if (next.length === 0) return <p className="m-0 text-[13px] text-muted">Este pedido está cerrado: ya no cambia de estado.</p>;

  const move = async (status: OrderStatus) => {
    if (status === "CANCELADO" && !confirmCancel) {
      setConfirmCancel(true);
      return;
    }
    setBusy(status);
    try {
      const updated = await api.patch<OrderDTO>(`/api/admin/orders/${orderId}`, { status });
      toast(`Pedido ${updated.reference}: ${updated.statusLabel}`);
      router.refresh();
    } catch (e) {
      toast(e instanceof ApiError ? e.message : "No se pudo actualizar el pedido.");
    } finally {
      setBusy(null);
      setConfirmCancel(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      {next.map((status) => {
        const cancel = status === "CANCELADO";
        return (
          <button
            key={status}
            type="button"
            disabled={busy !== null}
            onClick={() => move(status)}
            onBlur={() => cancel && setConfirmCancel(false)}
            className={`btn ${cancel ? "btn-danger" : status === "NUEVO" ? "btn-ghost" : ""}`}
          >
            {busy === status ? "Guardando…" : cancel && confirmCancel ? "¿Cancelar? Toca otra vez" : ORDER_STATUS_ACTIONS[status]}
          </button>
        );
      })}
    </div>
  );
}
