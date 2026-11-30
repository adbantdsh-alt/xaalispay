"use client";

import { canPortalBuild, usePortalAuth } from "@/lib/connect-portal-auth";
import { useEffect, useState } from "react";
import { extractApiError } from "@/lib/api-client";
import { portalApiFetch } from "@/lib/connect-portal-api-client";
import { formatPortalDate, type PortalAPIKey } from "./portal-types";

// Miroir de apps/connect/api_scopes.py. Aucune case cochée = accès complet.
const SCOPES: [string, string][] = [
  ["read", "Lecture"],
  ["accounts:write", "Comptes connectés (écriture)"],
  ["transactions:write", "Transactions (création)"],
  ["funds:write", "Mouvements de fonds (libération, remboursement, retrait)"],
  ["webhooks:write", "Endpoints webhook (création)"],
];

export function PortalApiKeysPage() {
  const [keys, setKeys] = useState<PortalAPIKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [label, setLabel] = useState("");
  const { user } = usePortalAuth();
  const [mode, setMode] = useState<"test" | "live">("test");
  const [restricted, setRestricted] = useState(false);
  const [scopes, setScopes] = useState<string[]>(["read"]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const fetchKeys = async () => {
    const res = await portalApiFetch("/api/v1/connect/portal/api-keys");
    if (res.ok) setKeys(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement initial
    fetchKeys();
  }, []);

  const createKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setCreating(true);
    const res = await portalApiFetch("/api/v1/connect/portal/api-keys", {
      method: "POST",
      body: JSON.stringify({ label, mode, scopes: restricted ? scopes : [] }),
    });
    const data = await res.json().catch(() => ({}));
    setCreating(false);
    if (!res.ok) {
      setError(extractApiError(data, "Création impossible"));
      return;
    }
    setRevealedKey(data.key);
    setLabel("");
    await fetchKeys();
  };

  const revokeKey = async (id: string) => {
    setRevokingId(id);
    await portalApiFetch(`/api/v1/connect/portal/api-keys/${id}/revoke`, { method: "POST" });
    setRevokingId(null);
    await fetchKeys();
  };

  return (
    <section className="admin-section">
      {revealedKey && (
        <div className="admin-hint-banner" style={{ flexDirection: "column", alignItems: "flex-start", gap: "0.4rem" }}>
          <span className="admin-hint-strong">Clé créée — copiez-la maintenant, elle ne sera plus affichée.</span>
          <code className="admin-mono" style={{ userSelect: "all", wordBreak: "break-all" }}>
            {revealedKey}
          </code>
          <button type="button" className="btn-secondary" onClick={() => setRevealedKey(null)}>
            J&apos;ai copié la clé
          </button>
        </div>
      )}

      {canPortalBuild(user) && (
      <article className="admin-card">
        <h2 className="admin-card-title">Créer une clé API</h2>
        <form onSubmit={createKey} className="admin-filters" style={{ alignItems: "flex-end" }}>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="key-label">
              Libellé (optionnel)
            </label>
            <input
              id="key-label"
              className="input-field input-compact"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="ex. serveur production"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="key-mode">
              Mode
            </label>
            <select
              id="key-mode"
              className="input-field input-compact"
              value={mode}
              onChange={(e) => setMode(e.target.value as "test" | "live")}
            >
              <option value="test">Test</option>
              {/* Live proposé seulement une fois activé par XaalisPay (sinon 403). */}
              {user?.platform_live_enabled && <option value="live">Live</option>}
            </select>
          </div>
          <button type="submit" className="btn-primary" disabled={creating || (restricted && scopes.length === 0)}>
            {creating ? "Création…" : "Créer"}
          </button>
        </form>
        <fieldset style={{ marginTop: "0.75rem", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
          <label style={{ display: "flex", gap: "0.5rem" }}>
            <input type="checkbox" checked={restricted} onChange={(e) => setRestricted(e.target.checked)} />
            Restreindre les permissions de cette clé (sinon : accès complet)
          </label>
          {restricted &&
            SCOPES.map(([value, scopeLabel]) => (
              <label key={value} style={{ display: "flex", gap: "0.5rem", marginLeft: "1.5rem" }}>
                <input
                  type="checkbox"
                  checked={scopes.includes(value)}
                  onChange={(e) =>
                    setScopes((s) => (e.target.checked ? [...s, value] : s.filter((v) => v !== value)))
                  }
                />
                {scopeLabel}
              </label>
            ))}
        </fieldset>
        {error && <p className="alert-danger" role="alert">{error}</p>}
      </article>
      )}

      <article className="admin-card">
        <h2 className="admin-card-title">Clés API</h2>
        {loading ? (
          <p className="admin-empty">Chargement…</p>
        ) : keys.length === 0 ? (
          <p className="admin-empty">Aucune clé API.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Préfixe</th>
                  <th>Libellé</th>
                  <th>Mode</th>
                  <th>Dernière utilisation</th>
                  <th>Créée le</th>
                  <th>Statut</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k.id}>
                    <td className="admin-mono">{k.key_prefix}</td>
                    <td>{k.label || "—"}</td>
                    <td>
                      {k.mode}
                      <br />
                      <span className="text-muted text-sm">{k.scopes.length ? k.scopes.join(", ") : "accès complet"}</span>
                    </td>
                    <td>{formatPortalDate(k.last_used_at)}</td>
                    <td>{formatPortalDate(k.created_at)}</td>
                    <td>
                      <span className={`admin-badge ${k.is_active ? "good" : "neutral"}`}>
                        {k.is_active ? "Active" : "Révoquée"}
                      </span>
                    </td>
                    <td>
                      {k.is_active && (
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={revokingId === k.id}
                          onClick={() => revokeKey(k.id)}
                        >
                          {revokingId === k.id ? "…" : "Révoquer"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </section>
  );
}
