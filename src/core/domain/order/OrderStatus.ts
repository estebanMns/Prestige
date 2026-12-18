import { ValidationError } from "../shared/DomainError";

/**
 * Ciclo de vida de un pedido. El pago llega por transferencia o Nequi/Daviplata fuera de la página,
 * así que un asesor confirma cada paso a mano desde el panel.
 */
export const ORDER_STATUSES = ["NUEVO", "PAGO_CONFIRMADO", "ENVIADO", "ENTREGADO", "CANCELADO"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  NUEVO: "Por confirmar pago",
  PAGO_CONFIRMADO: "Pago confirmado",
  ENVIADO: "Enviado",
  ENTREGADO: "Entregado",
  CANCELADO: "Cancelado",
};

/** Texto del botón que lleva a cada estado. */
export const ORDER_STATUS_ACTIONS: Record<OrderStatus, string> = {
  NUEVO: "Reabrir pedido",
  PAGO_CONFIRMADO: "Confirmar pago",
  ENVIADO: "Marcar como enviado",
  ENTREGADO: "Marcar como entregado",
  CANCELADO: "Cancelar pedido",
};

/** A qué estados se puede pasar desde cada uno. Entregado es final; un cancelado se puede reabrir. */
const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  NUEVO: ["PAGO_CONFIRMADO", "CANCELADO"],
  PAGO_CONFIRMADO: ["ENVIADO", "CANCELADO"],
  ENVIADO: ["ENTREGADO"],
  ENTREGADO: [],
  CANCELADO: ["NUEVO"],
};

/** Estados que cuentan como venta (el dinero ya se recibió). */
export const PAID_STATUSES: readonly OrderStatus[] = ["PAGO_CONFIRMADO", "ENVIADO", "ENTREGADO"];

export const OrderStatusPolicy = {
  next(from: OrderStatus): readonly OrderStatus[] {
    return TRANSITIONS[from];
  },
  ensureCanMove(from: OrderStatus, to: OrderStatus): void {
    if (!TRANSITIONS[from].includes(to)) {
      throw new ValidationError(`Un pedido «${ORDER_STATUS_LABELS[from]}» no puede pasar a «${ORDER_STATUS_LABELS[to]}».`, "status");
    }
  },
  isPaid(status: OrderStatus): boolean {
    return PAID_STATUSES.includes(status);
  },
};
