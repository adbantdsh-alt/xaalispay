// /home/user/xaalispay/src/components/connect-portal/PortalInvitationForm.tsx
"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/ui/BrandMark";
import { extractApiError } from "@/lib/api-client";
import { PORTAL_ROLE_LABELS, usePortalAuth, type PortalRole } from "@/lib/connect-portal-auth";
import { getApiBaseUrl } from "@/lib/site-url";

const MIN_PASSWORD_LENGTH = 10; // miroir de apps/connect/portal_auth.py

type Invitation = { email: string; role: PortalRole; platform_name: string };

/** Lit le jeton dans le fragment (#token=…), jamais envoyé au serveur web.
 * Vide au rendu serveur (le fragment n'existe que dans le navigateur). */
function tokenFromHash(): string {
  return new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
}
const noSubscribe = () => () => {};

/** Acceptation d'une invitation d'équipe : nom + mot de passe, puis session ouverte. */
export function PortalInvitationForm() {
  const router = useRouter();
  const { acceptInvitation } = usePortalAuth();
  const token = useSyncExternalStore(noSubscribe, tokenFromHash, () => "");
  const [hydrated, setHydrated] = useState(false);
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [lookupError, setLookupError] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- marque la fin de l'hydratation
    setHydrated(true);
    if (!token) return;
    let cancelled = false;
    fetch(`${getApiBaseUrl()}/api/v1/connect/portal/auth/invitations/lookup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok) setInvitation(data as Invitation);
        else setLookupError(extractApiError(data, "Invitation invalide ou expirée."));
      })
      .catch(() => !cancelled && setLookupError("Connexion impossible. Réessayez."));
    return () => {
      cancelled = true;
    };
  }, [token]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await acceptInvitation(token, name.trim(), password);
    setLoading(false);
    if (!result.ok) return setError(result.error || "Invitation impossible à accepter");
    router.replace("/connect/portal");
  };

  return (
    <div className="page-shell animate-fade-in" style={{ padding: "1.5rem 1.25rem" }}>
      <div style={{ marginTop: "2rem", marginBottom: "1.5rem" }}>
        <BrandMark size="lg" />
      </div>
      <h1 className="page-hero-title" style={{ fontSize: "2.25rem", letterSpacing: "-0.02em" }}>
        Rejoindre l&apos;équipe
      </h1>

      {!hydrated ? null : !token || lookupError ? (
        <p className="alert-danger mt-6" role="alert">
          {lookupError || "Lien d'invitation incomplet. Demandez un nouveau lien à votre équipe."}
        </p>
      ) : !invitation ? (
        <div className="surface-card mt-6" style={{ display: "flex", justifyContent: "center" }}>
          <div className="spinner" />
        </div>
      ) : (
        <form onSubmit={submit} className="surface-card mt-6" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <p>
            Vous êtes invité(e) sur le portail Connect de <strong>{invitation.platform_name}</strong> en tant que{" "}
            <strong>{PORTAL_ROLE_LABELS[invitation.role]}</strong>, avec l&apos;identifiant <strong>{invitation.email}</strong>.
          </p>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="invite-name">Votre nom</label>
            <input id="invite-name" className="input-field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="invite-password">
              Mot de passe ({MIN_PASSWORD_LENGTH} caractères minimum)
            </label>
            <input
              id="invite-password"
              className="input-field"
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="alert-danger" role="alert">{error}</p>}
          <button type="submit" className="btn-primary" disabled={loading || !name.trim() || password.length < MIN_PASSWORD_LENGTH}>
            {loading ? "Création…" : "Rejoindre l'équipe"}
          </button>
        </form>
      )}
    </div>
  );
}
