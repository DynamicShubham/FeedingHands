export interface IntegrationConfigStatus {
  supabase_configured: boolean;
  supabase_secret_configured: boolean;
  ai_configured: boolean;
  ai_provider: "groq" | "xai_grok" | "openai" | null;
  openai_configured: boolean;
  google_maps_server_configured: boolean;
  google_maps_browser_configured: boolean;
}

function hasValue(val: string | undefined): boolean {
  return Boolean(val && val.trim().length > 0);
}

/**
 * Reports whether external Phase 1 providers are configured without ever
 * returning or logging secret key values.
 */
export function getIntegrationConfigStatus(): IntegrationConfigStatus {
  const rawGrokOrXai =
    process.env.GROQ_API_KEY?.trim() ||
    process.env.XAI_API_KEY?.trim() ||
    process.env.GROK_API_KEY?.trim() ||
    "";
  const hasGroq =
    hasValue(process.env.GROQ_API_KEY) || rawGrokOrXai.startsWith("gsk_");
  const hasXai = !hasGroq && rawGrokOrXai.length > 0;
  const hasOpenAi = hasValue(process.env.OPENAI_API_KEY);
  const ai_provider = hasGroq
    ? "groq"
    : hasXai
    ? "xai_grok"
    : hasOpenAi
    ? "openai"
    : null;

  return {
    supabase_configured:
      hasValue(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      hasValue(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
    supabase_secret_configured: hasValue(process.env.SUPABASE_SECRET_KEY),
    ai_configured: hasGroq || hasXai || hasOpenAi,
    ai_provider,
    openai_configured: hasGroq || hasXai || hasOpenAi,
    google_maps_server_configured: hasValue(
      process.env.GOOGLE_MAPS_SERVER_API_KEY
    ),
    google_maps_browser_configured: hasValue(
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
    ),
  };
}
