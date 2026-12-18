import type { NextRequest } from "next/server";
import { controllers } from "@/presentation/http/controllers";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/** Cambia el estado de un pedido: { "status": "PAGO_CONFIRMADO" }. */
export const PATCH = async (req: NextRequest, { params }: Params) => controllers.orders.changeStatus(req, (await params).id);
