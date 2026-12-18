import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { controllers } from "@/presentation/http/controllers";
import { SETTINGS_TAG } from "@/presentation/server/cacheTags";

export const dynamic = "force-dynamic";

export const PUT = async (req: NextRequest) => {
  const res = await controllers.admin.saveSettings(req);
  if (res.ok) revalidateTag(SETTINGS_TAG);
  return res;
};
