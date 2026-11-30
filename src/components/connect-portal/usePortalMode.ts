// /home/user/xaalispay/src/components/connect-portal/usePortalMode.ts
"use client";

import { useSyncExternalStore } from "react";
import { usePortalAuth } from "@/lib/connect-portal-auth";
import { getPortalMode, type PortalMode } from "@/lib/connect-portal-api-client";

// Le mode ne change qu'avec un rechargement de page (voir PortalSidebar) :
// aucun abonnement nécessaire, seulement une lecture côté client.
const subscribe = () => () => {};

/** Mode effectif du portail : celui choisi (mémorisé par le navigateur), à
 * défaut le défaut serveur — live si la plateforme est activée, sinon test.
 * `null` au rendu serveur (localStorage n'y existe pas). */
export function usePortalMode(): PortalMode {
  const { user } = usePortalAuth();
  const stored = useSyncExternalStore(subscribe, getPortalMode, () => null);
  if (!user?.platform_live_enabled) return "test";
  return stored ?? "live";
}
