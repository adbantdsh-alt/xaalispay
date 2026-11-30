"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { extractApiError } from "./api-client";
import {
  getPortalApiAccessToken,
  getPortalMode,
  portalApiFetch,
  refreshPortalAccessToken,
  setPortalApiAccessToken,
  setPortalMode,
} from "./connect-portal-api-client";

export interface PortalUser {
  id: string;
  email: string;
  display_name: string;
  must_change_password: boolean;
  platform_id: string;
  platform_name: string;
  platform_slug: string;
  /** Live activé par XaalisPay : sinon le portail ne montre que le mode test. */
  platform_live_enabled: boolean;
}

/** Inscription self-service (voir backend apps/connect/signup.py). */
export interface PortalSignupPayload {
  company: string;
  contact_name: string;
  email: string;
  password: string;
  phone: string;
  ticket: string;
  country: string;
  website: string;
  accept_terms: boolean;
}

interface PortalAuthResult {
  ok: boolean;
  error?: string;
}

interface PortalAuthContextValue {
  user: PortalUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<PortalAuthResult>;
  signup: (payload: PortalSignupPayload) => Promise<PortalAuthResult>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const PortalAuthContext = createContext<PortalAuthContextValue | null>(null);

/** Un mode « live » mémorisé n'a plus de sens si la plateforme n'est pas
 * (ou plus) activée en live : on revient au défaut serveur (test). */
function syncModeWithUser(user: PortalUser | null) {
  if (user && !user.platform_live_enabled && getPortalMode() === "live") setPortalMode(null);
}

async function fetchMe(): Promise<PortalUser | null> {
  const res = await portalApiFetch("/api/v1/connect/portal/me");
  if (!res.ok) return null;
  const me: PortalUser = await res.json();
  syncModeWithUser(me);
  return me;
}

export function PortalAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PortalUser | null>(null);
  const [loading, setLoading] = useState(true);
  const bootstrapped = useRef(false);

  useEffect(() => {
    if (bootstrapped.current) return;
    bootstrapped.current = true;
    (async () => {
      try {
        const token = await refreshPortalAccessToken();
        if (!token) return;
        const me = await fetchMe();
        if (me) setUser(me);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<PortalAuthResult> => {
    const res = await fetch("/api/connect-portal/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: extractApiError(data, "Connexion échouée") };
    }
    setPortalApiAccessToken(data.access);
    syncModeWithUser(data.user);
    setUser(data.user);
    return { ok: true };
  }, []);

  const signup = useCallback(async (payload: PortalSignupPayload): Promise<PortalAuthResult> => {
    const res = await fetch("/api/connect-portal/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: extractApiError(data, "Inscription impossible") };
    }
    setPortalApiAccessToken(data.access);
    syncModeWithUser(data.user);
    setUser(data.user);
    return { ok: true };
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/connect-portal/auth/logout", { method: "POST" }).catch(() => {});
    setPortalApiAccessToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!getPortalApiAccessToken()) return;
    const me = await fetchMe();
    if (me) setUser(me);
  }, []);

  return (
    <PortalAuthContext.Provider value={{ user, loading, login, signup, logout, refreshUser }}>
      {children}
    </PortalAuthContext.Provider>
  );
}

export function usePortalAuth(): PortalAuthContextValue {
  const ctx = useContext(PortalAuthContext);
  if (!ctx) throw new Error("usePortalAuth doit être utilisé à l'intérieur de <PortalAuthProvider>");
  return ctx;
}
