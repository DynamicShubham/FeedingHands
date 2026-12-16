import { getIntegrationConfigStatus } from "@/lib/env";
import { ok } from "@/lib/errors";

export async function GET() {
  const cfg = getIntegrationConfigStatus();
  return ok({
    status: "ok",
    mode: cfg.supabase_configured
      ? "supabase_live_with_demo_fallback"
      : "demo_store",
    integrations: cfg,
  });
}
