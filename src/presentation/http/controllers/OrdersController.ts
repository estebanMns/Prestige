import type { NextRequest } from "next/server";
import type { UpdateOrderStatusUseCase } from "@/core/application/use-cases/orders/ManageOrdersUseCases";
import type { RequestContext } from "../RequestContext";
import { orderStatusSchema } from "../schemas";
import { BaseController } from "./BaseController";

/** Endpoints del panel para gestionar pedidos. La autorización la decide el caso de uso según el rol. */
export class OrdersController extends BaseController {
  constructor(
    private readonly context: RequestContext,
    private readonly updateStatus: UpdateOrderStatusUseCase,
  ) {
    super();
  }

  changeStatus = (request: NextRequest, id: string) =>
    this.handle(async () => {
      const { status } = await this.body(request, orderStatusSchema);
      return this.ok(await this.updateStatus.execute({ actor: await this.context.actor(request), id, status }));
    });
}
