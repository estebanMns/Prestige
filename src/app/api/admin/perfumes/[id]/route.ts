import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { controllers } from "@/presentation/http/controllers";
import { CATALOG_TAG } from "@/presentation/server/cacheTags";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/** Tras un cambio exitoso se invalida la caché para que la tienda muestre el catálogo actualizado. */
export const PUT = async (req: NextRequest, { params }: Params) => {
  const res = await controllers.admin.update(req, (await params).id);
  if (res.ok) revalidateTag(CATALOG_TAG);
  return res;
};

export const DELETE = async (req: NextRequest, { params }: Params) => {
  const res = await controllers.admin.remove(req, (await params).id);
  if (res.ok) revalidateTag(CATALOG_TAG);
  return res;
};
