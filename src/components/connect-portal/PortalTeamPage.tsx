// /home/user/xaalispay/src/components/connect-portal/PortalTeamPage.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { extractApiError } from "@/lib/api-client";
import { PORTAL_ROLE_LABELS, usePortalAuth, type PortalRole } from "@/lib/connect-portal-auth";
import { portalApiFetch } from "@/lib/connect-portal-api-client";
import { formatPortalDate } from "./portal-types";

type Member = {
  id: string;
  email: string;
  display_name: string;
  role: PortalRole;
  is_active: boolean;
  mfa_enabled: boolean;
  created_at: string;
};
type Invitation = { id: string; email: string; role: PortalRole; invited_by_email: string; expires_at: string };

const ROLES = Object.keys(PORTAL_ROLE_LABELS) as PortalRole[];
const ROLE_HINTS: Record<PortalRole, string> = {
  owner: "tout, y compris gérer les propriétaires",
  admin: "tout sauf gérer les propriétaires",
  developer: "clés API, webhooks, données — sans mouvements de fonds ni équipe",
  viewer: "consultation uniquement",
};

/** Équipe portail : membres, rôles, invitations par lien à usage unique. */
export function PortalTeamPage() {
  const { user } = usePortalAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<PortalRole>("developer");
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await portalApiFetch("/api/v1/connect/portal/team");
    if (res.ok) {
      const data = await res.json();
      setMembers(data.members);
      setInvitations(data.invitations);
    } else {
      setError(extractApiError(await res.json().catch(() => ({})), "Accès refusé"));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement initial
    load();
  }, [load]);

  const act = async (path: string, init: RequestInit) => {
    setError("");
    const res = await portalApiFetch(`/api/v1/connect/portal/team${path}`, init);
    const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(extractApiError(data, "Action impossible"));
      return null;
    }
    await load();
    return data as Record<string, unknown>;
  };

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = await act("/invitations", { method: "POST", body: JSON.stringify({ email: email.trim(), role }) });
    if (data) {
      setInviteUrl(String(data.invite_url));
      setEmail("");
    }
  };

  const assignable = ROLES.filter((r) => r !== "owner" || user?.role === "owner");

  return (
    <div className="admin-section" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {inviteUrl && (
        <div className="admin-hint-banner" style={{ flexDirection: "column", alignItems: "flex-start", gap: "0.4rem" }}>
          <span className="admin-hint-strong">
            Lien d&apos;invitation — copiez-le et transmettez-le à la personne invitée. Il ne sera plus affiché et expire dans 7 jours.
          </span>
          <code className="admin-mono" style={{ userSelect: "all", wordBreak: "break-all" }}>
            {inviteUrl}
          </code>
          <button type="button" className="btn-secondary" onClick={() => setInviteUrl(null)}>
            J&apos;ai copié le lien
          </button>
        </div>
      )}

      <article className="admin-card">
        <h2 className="admin-card-title">Inviter un membre</h2>
        <form onSubmit={invite} className="admin-filters" style={{ alignItems: "flex-end" }}>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="invite-email">Email</label>
            <input id="invite-email" type="email" className="input-field input-compact" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="invite-role">Rôle</label>
            <select id="invite-role" className="input-field input-compact" value={role} onChange={(e) => setRole(e.target.value as PortalRole)}>
              {assignable.map((r) => (
                <option key={r} value={r}>{PORTAL_ROLE_LABELS[r]}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-primary" disabled={!email.trim()}>Créer le lien</button>
        </form>
        <p className="text-muted mt-2 text-sm">
          {PORTAL_ROLE_LABELS[role]} : {ROLE_HINTS[role]}.
        </p>
      </article>

      {error && <p className="alert-danger" role="alert">{error}</p>}

      <article className="admin-card">
        <h2 className="admin-card-title">Membres</h2>
        {loading ? (
          <p className="admin-empty">Chargement…</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Membre</th>
                  <th>Rôle</th>
                  <th>Double authentification</th>
                  <th>Statut</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {members.map((m) => {
                  const isMe = m.id === user?.id;
                  const locked = isMe || (m.role === "owner" && user?.role !== "owner");
                  return (
                    <tr key={m.id}>
                      <td>
                        {m.display_name || "—"}
                        <br />
                        <span className="text-muted text-sm">{m.email}{isMe ? " (vous)" : ""}</span>
                      </td>
                      <td>
                        {locked ? (
                          PORTAL_ROLE_LABELS[m.role]
                        ) : (
                          <select
                            aria-label={`Rôle de ${m.email}`}
                            className="input-field input-compact"
                            value={m.role}
                            onChange={(e) => act(`/members/${m.id}`, { method: "PATCH", body: JSON.stringify({ role: e.target.value }) })}
                          >
                            {assignable.map((r) => (
                              <option key={r} value={r}>{PORTAL_ROLE_LABELS[r]}</option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td>
                        <span className={`admin-badge ${m.mfa_enabled ? "good" : "neutral"}`}>{m.mfa_enabled ? "Active" : "Inactive"}</span>
                      </td>
                      <td>
                        <span className={`admin-badge ${m.is_active ? "good" : "neutral"}`}>{m.is_active ? "Actif" : "Désactivé"}</span>
                      </td>
                      <td>
                        {!locked && (
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => act(`/members/${m.id}`, { method: "PATCH", body: JSON.stringify({ is_active: !m.is_active }) })}
                          >
                            {m.is_active ? "Désactiver" : "Réactiver"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {invitations.length > 0 && (
        <article className="admin-card">
          <h2 className="admin-card-title">Invitations en attente</h2>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Rôle</th>
                  <th>Invité par</th>
                  <th>Expire le</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {invitations.map((i) => (
                  <tr key={i.id}>
                    <td>{i.email}</td>
                    <td>{PORTAL_ROLE_LABELS[i.role]}</td>
                    <td>{i.invited_by_email || "—"}</td>
                    <td>{formatPortalDate(i.expires_at)}</td>
                    <td>
                      <button type="button" className="btn-secondary" onClick={() => act(`/invitations/${i.id}/revoke`, { method: "POST" })}>
                        Annuler
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      )}
    </div>
  );
}
