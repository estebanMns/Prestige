import type { Actor } from "../../../domain/auth/Actor";
import { ORDER_STATUSES, OrderStatusPolicy, type OrderStatus } from "../../../domain/order/OrderStatus";
import { NotFoundError } from "../../../domain/shared/DomainError";
import { Guard } from "../../../domain/shared/Guard";
import { Permission } from "../../../domain/user/Role";
import { toOrderDTO, type OrderDTO } from "../../dto/OrderDTO";
import type { AuditLogRepository, OrderRepository } from "../../ports/repositories";
import type { Clock } from "../../ports/services";
import type { UseCase } from "../../ports/UseCase";
import type { AuthorizationService } from "../../services/AuthorizationService";

/** Pedidos más recientes para el panel (hasta 500). */
export class ListOrdersUseCase implements UseCase<{ actor: Actor | null; limit?: number }, OrderDTO[]> {
  static readonly MAX = 500;

  constructor(
    private readonly orders: OrderRepository,
    private readonly authz: AuthorizationService,
  ) {}

  async execute({ actor, limit = ListOrdersUseCase.MAX }: { actor: Actor | null; limit?: number }): Promise<OrderDTO[]> {
    this.authz.ensure(actor, Permission.OrderRead);
    const records = await this.orders.latest(Math.min(Math.max(limit, 1), ListOrdersUseCase.MAX));
    return records.map(toOrderDTO);
  }
}

export class GetOrderUseCase implements UseCase<{ actor: Actor | null; id: string }, OrderDTO> {
  constructor(
    private readonly orders: OrderRepository,
    private readonly authz: AuthorizationService,
  ) {}

  async execute({ actor, id }: { actor: Actor | null; id: string }): Promise<OrderDTO> {
    this.authz.ensure(actor, Permission.OrderRead);
    const order = await this.orders.findById(id);
    if (!order) throw new NotFoundError("Pedido");
    return toOrderDTO(order);
  }
}

/** Avanza el pedido (confirmar pago, enviar, entregar, cancelar) respetando el orden permitido y lo deja en la auditoría. */
export class UpdateOrderStatusUseCase implements UseCase<{ actor: Actor | null; id: string; status: string }, OrderDTO> {
  constructor(
    private readonly orders: OrderRepository,
    private readonly authz: AuthorizationService,
    private readonly audit: AuditLogRepository,
    private readonly clock: Clock,
  ) {}

  async execute({ actor, id, status }: { actor: Actor | null; id: string; status: string }): Promise<OrderDTO> {
    const who = this.authz.ensure(actor, Permission.OrderUpdate);
    const target: OrderStatus = Guard.oneOf(status, ORDER_STATUSES, "status", "El estado");
    const order = await this.orders.findById(id);
    if (!order) throw new NotFoundError("Pedido");
    OrderStatusPolicy.ensureCanMove(order.status, target);

    const now = this.clock.now();
    await this.orders.updateStatus(id, target, now);
    await this.audit.record({
      actorId: who.userId,
      action: "order.status_changed",
      entity: "order",
      entityId: id,
      details: { reference: order.reference, from: order.status, to: target },
      at: now,
    });
    return toOrderDTO({ ...order, status: target, updatedAt: now });
  }
}
