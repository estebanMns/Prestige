import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "../../domain/order/Order";
import { ORDER_STATUS_LABELS, OrderStatusPolicy, type OrderStatus } from "../../domain/order/OrderStatus";
import { PRODUCT_TYPE_LABELS, type ProductType } from "../../domain/perfume/PerfumeEnums";
import { Money } from "../../domain/shared/Money";
import type { OrderRecord } from "../ports/repositories";

/** Forma serializable de un pedido para el panel. */
export interface OrderDTO {
  id: string;
  reference: string;
  status: OrderStatus;
  statusLabel: string;
  /** Estados a los que se puede mover desde el actual. */
  nextStatuses: OrderStatus[];
  paid: boolean;
  customer: { name: string; phone: string; phoneLabel: string; documentId: string; city: string; address: string; neighborhood: string };
  paymentMethod: PaymentMethod;
  paymentMethodLabel: string;
  notes: string;
  totalCop: number;
  totalLabel: string;
  itemCount: number;
  lines: {
    perfumeId: string | null;
    perfumeName: string;
    house: string;
    ml: number;
    type: ProductType;
    typeLabel: string;
    quantity: number;
    unitPriceLabel: string;
    subtotalLabel: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

/** +57 300 123 4567 para celulares colombianos; el resto con su indicativo. */
function formatPhone(digits: string): string {
  const m = /^(57)(\d{3})(\d{3})(\d{4})$/.exec(digits);
  return m ? `+${m[1]} ${m[2]} ${m[3]} ${m[4]}` : `+${digits}`;
}

export function toOrderDTO(o: OrderRecord): OrderDTO {
  return {
    id: o.id,
    reference: o.reference,
    status: o.status,
    statusLabel: ORDER_STATUS_LABELS[o.status],
    nextStatuses: [...OrderStatusPolicy.next(o.status)],
    paid: OrderStatusPolicy.isPaid(o.status),
    customer: { ...o.customer, phoneLabel: formatPhone(o.customer.phone) },
    paymentMethod: o.paymentMethod,
    paymentMethodLabel: PAYMENT_METHOD_LABELS[o.paymentMethod],
    notes: o.notes,
    totalCop: o.totalCop,
    totalLabel: Money.cop(o.totalCop).format(),
    itemCount: o.lines.reduce((n, l) => n + l.quantity, 0),
    lines: o.lines.map((l) => ({
      perfumeId: l.perfumeId,
      perfumeName: l.perfumeName,
      house: l.house,
      ml: l.ml,
      type: l.type,
      typeLabel: PRODUCT_TYPE_LABELS[l.type],
      quantity: l.quantity,
      unitPriceLabel: Money.cop(l.unitPriceCop).format(),
      subtotalLabel: Money.cop(l.unitPriceCop * l.quantity).format(),
    })),
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  };
}
