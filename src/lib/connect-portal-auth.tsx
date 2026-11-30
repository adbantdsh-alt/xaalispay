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
  /** Rôle dans l'équipe (voir backend apps/connect/portal_roles.py). */
  role: PortalRole;
  mfa_enabled: boolean;
}

export type PortalRole = "owner" | "admin" | "developer" | "viewer";

export const PORTAL_ROLE_LABELS: Record<PortalRole, string> = {
  owner: "Propriétaire",
  admin: "Administrateur",
  developer: "Développeur",
  viewer: "Lecture seule",
};

/** Équipe, journal d'audit, activation live, mouvements de fonds. */
export function isPortalManager(user: PortalUser | null): boolean {
  return user?.role === "owner" || user?.role === "admin";
}

/** Clés API, webhooks, création de données (tout sauf lecture seule). */
export function canPortalBuild(user: PortalUser | null): boolean {
  return Boolean(user) && user?.role !== "viewer";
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
  /** Mot de passe correct mais double authentification active : à passer
   * à completeMfa avec le code. */
  mfaToken?: string;
}

interface PortalAuthContextValue {
  user: PortalUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<PortalAuthResult>;
  completeMfa: (mfaToken: string, code: string) => Promise<PortalAuthResult>;
  signup: (payload: PortalSignupPayload) => Promise<PortalAuthResult>;
  acceptInvitation: (token: string, displayName: string, password: string) => Promise<PortalAuthResult>;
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

  /** POST vers une route Next qui ouvre une session portail (cookie httpOnly). */
  const openSession = useCallback(async (url: string, body: unknown, fallback: string): Promise<PortalAuthResult> => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: extractApiError(data, fallback) };
    }
    if (data.mfa_required) {
      return { ok: false, mfaToken: data.mfa_token as string };
    }
    setPortalApiAccessToken(data.access);
    syncModeWithUser(data.user);
    setUser(data.user);
    return { ok: true };
  }, []);

  const login = useCallback(
    (email: string, password: string) =>
      openSession("/api/connect-portal/auth/login", { email, password }, "Connexion échouée"),
    [openSession]
  );

  const completeMfa = useCallback(
    (mfaToken: string, code: string) =>
      openSession("/api/connect-portal/auth/login/mfa", { mfa_token: mfaToken, code }, "Code incorrect"),
    [openSession]
  );

  const signup = useCallback(
    (payload: PortalSignupPayload) => openSession("/api/connect-portal/auth/signup", payload, "Inscription impossible"),
    [openSession]
  );

  const acceptInvitation = useCallback(
    (token: string, displayName: string, password: string) =>
      openSession(
        "/api/connect-portal/auth/invitations/accept",
        { token, display_name: displayName, password },
        "Invitation impossible à accepter"
      ),
    [openSession]
  );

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
    <PortalAuthContext.Provider value={{ user, loading, login, completeMfa, signup, acceptInvitation, logout, refreshUser }}>
      {children}
    </PortalAuthContext.Provider>
  );
}

export function usePortalAuth(): PortalAuthContextValue {
  const ctx = useContext(PortalAuthContext);
  if (!ctx) throw new Error("usePortalAuth doit être utilisé à l'intérieur de <PortalAuthProvider>");
  return ctx;
}
