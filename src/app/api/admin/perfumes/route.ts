import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { controllers } from "@/presentation/http/controllers";
import { CATALOG_TAG } from "@/presentation/server/cacheTags";

export const dynamic = "force-dynamic";

export const POST = async (req: NextRequest) => {
  const res = await controllers.admin.create(req);
  if (res.ok) revalidateTag(CATALOG_TAG);
  return res;
};
