import { getApiBaseUrl } from "./site-url";

/** Miroir de src/lib/api-client.ts, mais pour la session du portail Connect
 * — module SÉPARÉ avec sa propre variable de token en mémoire, jamais
 * partagée avec currentAccessToken (api-client.ts) : un même navigateur peut
 * avoir une session vendeur/admin ET une session portail ouvertes dans deux
 * onglets différents, sans que l'une n'écrase le token de l'autre. */
let currentPortalAccessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setPortalApiAccessToken(token: string | null) {
  currentPortalAccessToken = token;
}

export function getPortalApiAccessToken(): string | null {
  return currentPortalAccessToken;
}

/** Mode des données du portail (bac à sable ou argent réel), envoyé à
 * l'API dans l'en-tête X-XaalisPay-Mode. `null` = défaut serveur (live si la
 * plateforme est activée en live, sinon test). Mémorisé par navigateur. */
export type PortalMode = "test" | "live";
const PORTAL_MODE_STORAGE_KEY = "xaalispay-connect-portal-mode";
const PORTAL_MODE_HEADER = "X-XaalisPay-Mode";
// /me ne porte jamais le mode : il doit toujours répondre, même si le mode
// mémorisé n'est plus autorisé (live désactivé entre-temps), sinon la
// session tomberait en boucle sur la page de connexion.
const PATHS_WITHOUT_MODE = ["/api/v1/connect/portal/me"];

export function getPortalMode(): PortalMode | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(PORTAL_MODE_STORAGE_KEY);
  return raw === "test" || raw === "live" ? raw : null;
}

export function setPortalMode(mode: PortalMode | null) {
  if (typeof window === "undefined") return;
  if (mode) window.localStorage.setItem(PORTAL_MODE_STORAGE_KEY, mode);
  else window.localStorage.removeItem(PORTAL_MODE_STORAGE_KEY);
}

export async function refreshPortalAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = runRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function runRefresh(): Promise<string | null> {
  const doFetch = async () => {
    try {
      const res = await fetch("/api/connect-portal/auth/refresh", { method: "POST" });
      if (!res.ok) {
        currentPortalAccessToken = null;
        return null;
      }
      const data = await res.json();
      currentPortalAccessToken = data.access as string;
      return currentPortalAccessToken;
    } catch {
      currentPortalAccessToken = null;
      return null;
    }
  };
  // Même verrou inter-onglets que api-client.ts (voir son commentaire) — sous
  // un nom de verrou distinct pour ne jamais se sérialiser avec un refresh
  // vendeur/admin concurrent, qui n'a rien à voir.
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request("xaalispay-connect-portal-refresh-token", doFetch);
  }
  return doFetch();
}

/** Appelle directement l'API Django Connect portail. Rejoue UNE fois après
 * un refresh automatique sur 401 — même contrat que apiFetch. */
export async function portalApiFetch(
  path: string,
  init: RequestInit = {},
  _retried = false
): Promise<Response> {
  const headers = new Headers(init.headers);
  if (currentPortalAccessToken) {
    headers.set("Authorization", `Bearer ${currentPortalAccessToken}`);
  }
  const mode = getPortalMode();
  if (mode && !PATHS_WITHOUT_MODE.includes(path) && !headers.has(PORTAL_MODE_HEADER)) {
    headers.set(PORTAL_MODE_HEADER, mode);
  }
  if (init.body && typeof init.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, { ...init, headers });
  } catch {
    return new Response(
      JSON.stringify({ error: "Connexion impossible. Vérifiez votre réseau et réessayez." }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  if (response.status === 401 && !_retried) {
    const newToken = await refreshPortalAccessToken();
    if (newToken) {
      return portalApiFetch(path, init, true);
    }
  }

  return response;
}
