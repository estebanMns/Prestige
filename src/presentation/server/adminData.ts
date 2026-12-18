import "server-only";
import { cache } from "react";
import { Permission, RolePolicy } from "@/core/domain/user/Role";
import { container } from "@/infrastructure/di/Container";
import { requireActor } from "./session";

/**
 * Catálogo completo para el panel, leído una sola vez por petición: el marco (contador de alertas)
 * y la página (resumen o tabla) comparten el mismo resultado. Sin caché entre peticiones: el panel
 * siempre muestra el estado actual de la base.
 */
export const loadAdminPerfumes = cache(() => container().listPerfumes.execute({}));

/** Pedidos recientes para el panel, o null si el rol no puede verlos. Una sola lectura por petición. */
export const loadAdminOrders = cache(async () => {
  const actor = await requireActor();
  if (!RolePolicy.allows(actor.role, Permission.OrderRead)) return null;
  return container().listOrders.execute({ actor });
});
