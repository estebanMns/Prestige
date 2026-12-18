import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { toPerfumeSummary } from "@/core/application/dto/PerfumeDTO";
import { container } from "@/infrastructure/di/Container";
import { CATALOG_TAG, SETTINGS_TAG } from "./cacheTags";

/**
 * Datos de la tienda para los componentes de servidor.
 * `unstable_cache` guarda el resultado entre peticiones (el panel lo invalida con revalidateTag al guardar);
 * `cache` evita repetir el trabajo dentro de la misma petición.
 * El catálogo se guarda en su forma liviana (sin descripciones) para que quepa en la caché y pese poco en la página.
 */
const cachedCatalog = unstable_cache(
  async () => (await container().listPerfumes.execute({})).map(toPerfumeSummary),
  ["store-catalog-summary-v1"],
  { tags: [CATALOG_TAG], revalidate: 3600 },
);

const cachedSettings = unstable_cache(() => container().getStoreSettings.execute(), ["store-settings-v1"], {
  tags: [SETTINGS_TAG],
  revalidate: 3600,
});

export const loadCatalog = cache(() => cachedCatalog());
export const loadStoreSettings = cache(() => cachedSettings());
