import type { Pool } from "pg";
import type { OrderRecord, OrderRepository } from "@/core/application/ports/repositories";
import type { Order, PaymentMethod } from "@/core/domain/order/Order";
import type { OrderStatus } from "@/core/domain/order/OrderStatus";
import type { ProductType } from "@/core/domain/perfume/PerfumeEnums";

interface OrderRow {
  id: string;
  reference: string;
  status: OrderStatus;
  customer_name: string;
  customer_phone: string;
  customer_document: string;
  customer_city: string;
  customer_address: string;
  customer_neighborhood: string;
  payment_method: PaymentMethod;
  notes: string;
  total_cop: number;
  created_at: Date;
  updated_at: Date;
  lines: { perfume_id: string | null; perfume_name: string; house: string; ml: number; type: ProductType; unit_price_cop: number; quantity: number }[];
}

/** Las líneas llegan en la misma consulta como JSON, ordenadas como las armó el cliente. */
const SELECT = `
  SELECT o.*,
    COALESCE((
      SELECT json_agg(json_build_object(
        'perfume_id', l.perfume_id, 'perfume_name', l.perfume_name, 'house', l.house, 'ml', l.ml,
        'type', l.type, 'unit_price_cop', l.unit_price_cop, 'quantity', l.quantity) ORDER BY l.position)
      FROM order_lines l WHERE l.order_id = o.id
    ), '[]'::json) AS lines
  FROM orders o`;

function toRecord(r: OrderRow): OrderRecord {
  return {
    id: r.id,
    reference: r.reference,
    status: r.status,
    customer: {
      name: r.customer_name,
      phone: r.customer_phone,
      documentId: r.customer_document,
      city: r.customer_city,
      address: r.customer_address,
      neighborhood: r.customer_neighborhood,
    },
    paymentMethod: r.payment_method,
    notes: r.notes,
    totalCop: r.total_cop,
    lines: r.lines.map((l) => ({
      perfumeId: l.perfume_id,
      perfumeName: l.perfume_name,
      house: l.house,
      ml: l.ml,
      type: l.type,
      unitPriceCop: l.unit_price_cop,
      quantity: l.quantity,
    })),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export class PgOrderRepository implements OrderRepository {
  constructor(private readonly db: Pool) {}

  /** Pedido y líneas en una transacción: o queda todo o no queda nada. */
  async create(id: string, order: Order, at: Date): Promise<void> {
    const client = await this.db.connect();
    try {
      await client.query("BEGIN");
      const c = order.customer;
      await client.query(
        `INSERT INTO orders (id, reference, status, customer_name, customer_phone, customer_document, customer_city,
           customer_address, customer_neighborhood, payment_method, notes, total_cop, created_at, updated_at)
         VALUES ($1, $2, 'NUEVO', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $12)`,
        [id, order.reference, c.name, c.phone.digits, c.documentId, c.city, c.address, c.neighborhood, order.paymentMethod, order.notes, order.total().amount, at],
      );
      for (const [position, line] of order.lines.entries()) {
        await client.query(
          `INSERT INTO order_lines (order_id, position, perfume_id, perfume_name, house, ml, type, unit_price_cop, quantity)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [id, position, line.perfumeId ?? null, line.perfumeName, line.house, line.ml, line.type, line.unitPrice.amount, line.quantity],
        );
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async latest(limit: number): Promise<OrderRecord[]> {
    const { rows } = await this.db.query<OrderRow>(`${SELECT} ORDER BY o.created_at DESC LIMIT $1`, [limit]);
    return rows.map(toRecord);
  }

  async findById(id: string): Promise<OrderRecord | null> {
    // Un id con formato inválido no es un error del servidor: simplemente no existe.
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const { rows } = await this.db.query<OrderRow>(`${SELECT} WHERE o.id = $1`, [id]);
    return rows[0] ? toRecord(rows[0]) : null;
  }

  async updateStatus(id: string, status: OrderStatus, at: Date): Promise<void> {
    await this.db.query("UPDATE orders SET status = $2, updated_at = $3 WHERE id = $1", [id, status, at]);
  }
}
