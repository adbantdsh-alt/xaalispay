// /home/user/xaalispay/src/components/connect-portal/PortalAuditPage.tsx
"use client";

import { useEffect, useState } from "react";
import { portalApiFetch } from "@/lib/connect-portal-api-client";
import { formatPortalDate } from "./portal-types";

type AuditEvent = {
  id: number;
  action: string;
  target: string;
  metadata: Record<string, unknown>;
  actor_email: string;
  ip_address: string | null;
  created_at: string;
};

// Libellés des actions tracées (voir backend portal_roles.audit).
const ACTION_LABELS: Record<string, string> = {
  "api_key.created": "Clé API créée",
  "api_key.revoked": "Clé API révoquée",
  "webhook_endpoint.created": "Endpoint webhook créé",
  "webhook_endpoint.updated": "Endpoint webhook modifié",
  "webhook.resent": "Webhook renvoyé",
  "webhook.test_sent": "Webhook de test envoyé",
  "team.invited": "Membre invité",
  "team.invitation_revoked": "Invitation annulée",
  "team.invitation_accepted": "Invitation acceptée",
  "team.member_updated": "Membre modifié",
  "mfa.enabled": "Double authentification activée",
  "mfa.disabled": "Double authentification désactivée",
  "mfa.recovery_codes_regenerated": "Codes de secours renouvelés",
  "password.changed": "Mot de passe changé",
  "live_activation.submitted": "Demande d'activation live envoyée",
};

/** Journal des 200 dernières actions sensibles (propriétaire/administrateur). */
export function PortalAuditPage() {
  const [events, setEvents] = useState<AuditEvent[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    portalApiFetch("/api/v1/connect/portal/audit-events").then(async (res) => {
      if (cancelled) return;
      if (res.ok) setEvents(await res.json());
      else setError("Journal réservé aux propriétaires et administrateurs.");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="admin-section">
      <article className="admin-card">
        <h2 className="admin-card-title">Journal d&apos;activité</h2>
        {error ? (
          <p className="alert-danger" role="alert">{error}</p>
        ) : events === null ? (
          <p className="admin-empty">Chargement…</p>
        ) : events.length === 0 ? (
          <p className="admin-empty">Aucune action enregistrée.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Action</th>
                  <th>Objet</th>
                  <th>Par</th>
                  <th>Adresse IP</th>
                </tr>
              </thead>
              <tbody>
                {events.map((e) => (
                  <tr key={e.id}>
                    <td>{formatPortalDate(e.created_at)}</td>
                    <td>{ACTION_LABELS[e.action] ?? e.action}</td>
                    <td className="admin-mono">{e.target || "—"}</td>
                    <td>{e.actor_email || "Clé API"}</td>
                    <td className="admin-mono">{e.ip_address || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </div>
  );
}
