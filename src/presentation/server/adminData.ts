import "server-only";
import { cache } from "react";
import { container } from "@/infrastructure/di/Container";

/**
 * Catálogo completo para el panel, leído una sola vez por petición: el marco (contador de alertas)
 * y la página (resumen o tabla) comparten el mismo resultado. Sin caché entre peticiones: el panel
 * siempre muestra el estado actual de la base.
 */
export const loadAdminPerfumes = cache(() => container().listPerfumes.execute({}));
