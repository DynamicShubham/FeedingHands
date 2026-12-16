"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { DemoAccount } from "@/types/domain";

interface IntegrationsStatus {
  openai_configured: boolean;
  ai_configured?: boolean;
  ai_provider?: "groq" | "xai_grok" | "openai" | null;
  google_maps_configured: boolean;
  supabase_configured: boolean;
}

interface DemoSessionContextValue {
  account: DemoAccount | null;
  accounts: DemoAccount[];
  integrations: IntegrationsStatus;
  loading: boolean;
  switchAccount: (accountId: string) => Promise<DemoAccount | null>;
  clearSession: () => Promise<void>;
  refreshSession: () => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const DemoSessionContext = createContext<DemoSessionContextValue | null>(null);

export function DemoSessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [account, setAccount] = useState<DemoAccount | null>(null);
  const [accounts, setAccounts] = useState<DemoAccount[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationsStatus>({
    openai_configured: false,
    google_maps_configured: false,
    supabase_configured: false,
  });
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/demo/session", { cache: "no-store" });
      const json = await res.json();
      if (json.success) {
        setAccount(json.data.current_account ?? null);
        setAccounts(json.data.demo_accounts ?? []);
        if (json.data.integrations) {
          setIntegrations(json.data.integrations);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const switchAccount = useCallback(async (accountId: string) => {
    const res = await fetch("/api/demo/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ account_id: accountId }),
    });
    const json = await res.json();
    if (json.success) {
      setAccount(json.data.current_account);
      return json.data.current_account as DemoAccount;
    }
    return null;
  }, []);

  const clearSession = useCallback(async () => {
    await fetch("/api/demo/session", { method: "DELETE" });
    setAccount(null);
  }, []);

  const resetDemoData = useCallback(async () => {
    await fetch("/api/demo/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset_demo_data" }),
    });
  }, []);

  return (
    <DemoSessionContext.Provider
      value={{
        account,
        accounts,
        integrations,
        loading,
        switchAccount,
        clearSession,
        refreshSession,
        resetDemoData,
      }}
    >
      {children}
    </DemoSessionContext.Provider>
  );
}

export function useDemoSession() {
  const ctx = useContext(DemoSessionContext);
  if (!ctx) {
    throw new Error("useDemoSession must be used inside DemoSessionProvider");
  }
  return ctx;
}
