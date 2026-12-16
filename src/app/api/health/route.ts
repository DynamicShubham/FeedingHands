import { getIntegrationConfigStatus } from "@/lib/env";
import { ok } from "@/lib/errors";

export async function GET() {
  return ok({
    status: "ok",
    mode: getIntegrationConfigStatus().supabase_configured
      ? "supabase_configured_pending_migration"
      : "demo_store",
    integrations: getIntegrationConfigStatus(),
  });
}
