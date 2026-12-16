import { cookies } from "next/headers";
import { z } from "zod";
import { getIntegrationConfigStatus } from "@/lib/env";
import { AppError, fail, ok } from "@/lib/errors";
import { assertSameOrigin, checkRateLimit } from "@/lib/security";
import { findDemoAccount, resetDemoStore } from "@/lib/store";
import {
  DEMO_SESSION_COOKIE,
  getDemoSession,
  listDemoAccounts,
} from "@/services/session";

const SwitchSessionSchema = z.object({
  account_id: z.string().min(1),
});

export async function GET() {
  try {
    const current = await getDemoSession();
    const cfg = getIntegrationConfigStatus();
    return ok({
      current_account: current,
      demo_accounts: listDemoAccounts(),
      integrations: {
        openai_configured: cfg.openai_configured,
        ai_configured: cfg.ai_configured,
        ai_provider: cfg.ai_provider,
        google_maps_configured: cfg.google_maps_server_configured,
        supabase_configured: cfg.supabase_configured,
      },
    });
  } catch (err) {
    return fail(err);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    checkRateLimit("demo:session:post", 30);
    const body = (await req.json()) as Record<string, unknown>;
    if (body?.action === "reset_demo_data") {
      resetDemoStore();
      return ok({ reset: true });
    }

    const parsed = SwitchSessionSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("VALIDATION_ERROR", 422, "Invalid demo account ID.");
    }

    const account = findDemoAccount(parsed.data.account_id);
    if (!account) {
      throw new AppError(
        "NOT_FOUND",
        404,
        "Demo account not found. Admin roles cannot be selected in demo mode."
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(DEMO_SESSION_COOKIE, account.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return ok({ current_account: account });
  } catch (err) {
    return fail(err);
  }
}

export async function DELETE() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete(DEMO_SESSION_COOKIE);
    return ok({ current_account: null });
  } catch (err) {
    return fail(err);
  }
}
