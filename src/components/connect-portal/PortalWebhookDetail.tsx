"use client";

import { useCallback, useEffect, useState } from "react";
import { canPortalBuild, usePortalAuth } from "@/lib/connect-portal-auth";
import { portalApiFetch } from "@/lib/connect-portal-api-client";
import { formatPortalDate, type PortalWebhookDelivery } from "./portal-types";

export function PortalWebhookDetail({ endpointId, onClose }: { endpointId: string; onClose: () => void }) {
  const [deliveries, setDeliveries] = useState<PortalWebhookDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const { user } = usePortalAuth();
  const base = `/api/v1/connect/portal/webhook-endpoints/${endpointId}`;

  const load = useCallback(async () => {
    const res = await portalApiFetch(`${base}/deliveries`);
    if (res.ok) setDeliveries(await res.json());
    setLoading(false);
  }, [base]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement initial
    load();
  }, [load]);

  // Test et renvoi : la livraison part en arrière-plan ; on recharge la liste.
  const send = async (path: string, done: string) => {
    setNotice("");
    const res = await portalApiFetch(`${base}${path}`, { method: "POST" });
    setNotice(res.ok ? done : "Envoi impossible.");
    await load();
  };

  return (
    <div className="admin-modal-backdrop" onClick={onClose}>
      <article className="admin-modal" onClick={(e) => e.stopPropagation()}>
        <header className="admin-modal-head">
          <div className="admin-modal-head-title">Livraisons webhook</div>
          <button type="button" className="admin-modal-close" onClick={onClose} aria-label="Fermer">
            ×
          </button>
        </header>

        {canPortalBuild(user) && (
          <div className="admin-filters" style={{ padding: "0.75rem 1rem" }}>
            <button type="button" className="btn-secondary" onClick={() => send("/test", "Événement de test envoyé.")}>
              Envoyer un événement de test
            </button>
            {notice && <span className="text-muted text-sm">{notice}</span>}
          </div>
        )}

        {loading ? (
          <p className="admin-empty">Chargement…</p>
        ) : deliveries.length === 0 ? (
          <p className="admin-empty">Aucune livraison pour l&apos;instant.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Événement</th>
                  <th>Statut</th>
                  <th>Tentatives</th>
                  <th>Dernière erreur</th>
                  <th>Date</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {deliveries.map((d) => (
                  <tr key={d.id}>
                    <td className="admin-mono">{d.event_type}</td>
                    <td>
                      <span
                        className={`admin-badge ${d.status === "succeeded" ? "good" : d.status === "failed" ? "bad" : "warn"}`}
                      >
                        {d.status}
                      </span>
                    </td>
                    <td>{d.attempts}</td>
                    <td className="admin-dispute-reason">{d.last_error || "—"}</td>
                    <td>{formatPortalDate(d.created_at)}</td>
                    <td>
                      {canPortalBuild(user) && (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => send(`/deliveries/${d.id}/resend`, "Livraison renvoyée.")}
                        >
                          Renvoyer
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
    </div>
  );
}
