// /home/user/xaalispay/src/components/connect-portal/PortalSecurityPage.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { extractApiError } from "@/lib/api-client";
import { usePortalAuth } from "@/lib/connect-portal-auth";
import { portalApiFetch } from "@/lib/connect-portal-api-client";

const API = "/api/v1/connect/portal/security/mfa";

/** Sécurité du compte : double authentification (TOTP) et codes de secours. */
export function PortalSecurityPage() {
  const { user, refreshUser } = usePortalAuth();
  const [setup, setSetup] = useState<{ secret: string; otpauth_uri: string } | null>(null);
  const [qr, setQr] = useState("");
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // QR généré dans le navigateur : le secret ne part vers aucun service tiers.
  useEffect(() => {
    if (!setup) return;
    let cancelled = false;
    QRCode.toDataURL(setup.otpauth_uri, { margin: 1, width: 200 }).then((url) => !cancelled && setQr(url));
    return () => {
      cancelled = true;
    };
  }, [setup]);

  const call = async (path: string, body?: unknown) => {
    setBusy(true);
    setError("");
    const res = await portalApiFetch(`${API}${path}`, { method: "POST", body: body ? JSON.stringify(body) : undefined });
    setBusy(false);
    const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(extractApiError(data, "Action impossible"));
      return null;
    }
    return data as Record<string, unknown>;
  };

  const start = async () => {
    const data = await call("/setup");
    if (data) setSetup(data as { secret: string; otpauth_uri: string });
  };

  const confirm = async () => {
    const data = await call("/confirm", { code: code.trim() });
    if (!data) return;
    setRecoveryCodes(data.recovery_codes as string[]);
    setSetup(null);
    setCode("");
    await refreshUser();
  };

  const disable = async () => {
    if (!(await call("/disable", { code: code.trim() }))) return;
    setCode("");
    await refreshUser();
  };

  const regenerate = async () => {
    const data = await call("/recovery-codes", { code: code.trim() });
    if (!data) return;
    setRecoveryCodes(data.recovery_codes as string[]);
    setCode("");
  };

  return (
    <div className="admin-section" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {recoveryCodes && (
        <div className="admin-hint-banner" style={{ flexDirection: "column", alignItems: "flex-start", gap: "0.4rem" }}>
          <span className="admin-hint-strong">
            Codes de secours — notez-les en lieu sûr. Chacun ne sert qu&apos;une fois, si vous perdez votre téléphone. Ils ne seront plus affichés.
          </span>
          <code className="admin-mono" style={{ userSelect: "all", whiteSpace: "pre-wrap" }}>
            {recoveryCodes.join("\n")}
          </code>
          <button type="button" className="btn-secondary" onClick={() => setRecoveryCodes(null)}>
            Je les ai notés
          </button>
        </div>
      )}

      <article className="admin-card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        <h2 className="admin-card-title">Double authentification</h2>
        {user?.mfa_enabled ? (
          <>
            <p>
              <span className="admin-badge good">Active</span> Un code de votre application d&apos;authentification est demandé à chaque connexion.
            </p>
            <div className="admin-filters" style={{ alignItems: "flex-end" }}>
              <input
                aria-label="Code actuel"
                className="input-field input-compact"
                placeholder="Code actuel ou de secours"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <button type="button" className="btn-secondary" disabled={busy || !code.trim()} onClick={regenerate}>
                Nouveaux codes de secours
              </button>
              <button type="button" className="btn-secondary" disabled={busy || !code.trim()} onClick={disable}>
                Désactiver
              </button>
            </div>
          </>
        ) : setup ? (
          <>
            <p>Scannez ce QR code avec votre application d&apos;authentification (Google Authenticator, Authy, 1Password…), puis saisissez le code affiché.</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- image générée localement (data URL) */}
            {qr && <img src={qr} alt="QR code de double authentification" width={200} height={200} />}
            <p className="text-muted text-sm">
              Impossible de scanner ? Clé à saisir : <code className="admin-mono" style={{ userSelect: "all" }}>{setup.secret}</code>
            </p>
            <div className="admin-filters" style={{ alignItems: "flex-end" }}>
              <input
                aria-label="Code à 6 chiffres"
                className="input-field input-compact"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              />
              <button type="button" className="btn-primary" disabled={busy || code.length !== 6} onClick={confirm}>
                Activer
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-muted">
              Protégez votre compte : en plus du mot de passe, un code à usage unique de votre téléphone sera demandé à la connexion.
            </p>
            <button type="button" className="btn-primary" disabled={busy} onClick={start}>
              Configurer la double authentification
            </button>
          </>
        )}
        {error && <p className="alert-danger" role="alert">{error}</p>}
      </article>

      <article className="admin-card">
        <h2 className="admin-card-title">Mot de passe</h2>
        <Link href="/connect/portal/change-password" className="btn-secondary">
          Changer mon mot de passe
        </Link>
      </article>
    </div>
  );
}
