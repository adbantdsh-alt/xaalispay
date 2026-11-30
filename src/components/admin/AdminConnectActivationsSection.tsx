// /home/user/xaalispay/src/components/admin/AdminConnectActivationsSection.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, ShieldCheck } from "lucide-react";
import { apiFetch, extractApiError } from "@/lib/api-client";
import { COUNTRIES } from "@/lib/utils";
import { handleAdminAuthStatus } from "./AdminDataProvider";
import { formatAdminDate } from "./admin-types";
import {
  DetailPanel,
  DetailSection,
  EmptyState,
  EntityCell,
  KeyValues,
  Panel,
  StatusPill,
  Tabs,
  type Tone,
} from "./AdminUI";

type ActivationStatus = "draft" | "submitted" | "approved" | "rejected";

type ActivationDocument = {
  id: string;
  kind: string;
  kind_label: string;
  original_name: string;
  size: number;
  url?: string | null;
};

type Activation = {
  id: string;
  status: ActivationStatus;
  platform_id: string;
  platform_name: string;
  platform_slug: string;
  platform_self_signup: boolean;
  legal_name: string;
  legal_form: string;
  registration_number: string;
  tax_id: string;
  address: string;
  country: string;
  website: string;
  business_description: string;
  monthly_volume: string;
  representative_name: string;
  representative_role: string;
  beneficial_owners: { name: string; ownership_percent: number }[];
  payout_method: string;
  payout_phone: string;
  payout_phone_verified: boolean;
  agreement_version: string;
  agreement_accepted_at: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewed_by_name: string;
  review_note: string;
  documents: ActivationDocument[];
};

const STATUS: Record<ActivationStatus, { label: string; tone: Tone }> = {
  draft: { label: "Brouillon", tone: "neutral" },
  submitted: { label: "À examiner", tone: "warn" },
  approved: { label: "Approuvée", tone: "good" },
  rejected: { label: "Refusée", tone: "bad" },
};

const FILTERS: { value: string; label: string }[] = [
  { value: "submitted", label: "À examiner" },
  { value: "approved", label: "Approuvées" },
  { value: "rejected", label: "Refusées" },
  { value: "draft", label: "Brouillons" },
  { value: "all", label: "Toutes" },
];

// Aligné sur ConnectAccessRequest.Volume (backend).
const VOLUME_LABELS: Record<string, string> = {
  lt_1m: "< 1 M F / mois",
  "1m_10m": "1–10 M F / mois",
  "10m_50m": "10–50 M F / mois",
  gt_50m: "> 50 M F / mois",
};

const countryLabel = (code: string) => COUNTRIES.find((c) => c.code === code)?.label ?? code;
const sizeLabel = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} Mo` : `${Math.ceil(bytes / 1024)} Ko`);

/** File de revue des demandes d'activation des paiements réels (dossiers
 * KYB) : l'approbation active le live de la plateforme. */
export function AdminConnectActivationsSection() {
  const router = useRouter();
  const [rows, setRows] = useState<Activation[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("submitted");
  const [detail, setDetail] = useState<Activation | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const fetchRows = useCallback(async () => {
    const res = await apiFetch(`/api/admin/connect/live-activations?status=${filter}`);
    if (handleAdminAuthStatus(res.status, router, "/admin/connect/activations")) return;
    if (res.ok) setRows(await res.json());
    setLoading(false);
  }, [filter, router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement initial + changement de filtre
    fetchRows();
  }, [fetchRows]);

  // Le détail recharge la demande : c'est lui qui génère les liens signés
  // (valables 10 min) vers les pièces.
  async function openDetail(id: string) {
    setError("");
    setNote("");
    const res = await apiFetch(`/api/admin/connect/live-activations/${id}`);
    if (res.ok) setDetail(await res.json());
  }

  async function decide(decision: "approve" | "reject") {
    if (!detail) return;
    if (decision === "approve" && !window.confirm(`Activer les paiements réels pour ${detail.platform_name} ?`)) return;
    setBusy(true);
    setError("");
    const res = await apiFetch(`/api/admin/connect/live-activations/${detail.id}/${decision}`, {
      method: "POST",
      body: JSON.stringify(decision === "reject" ? { note } : {}),
    });
    setBusy(false);
    if (!res.ok) {
      setError(extractApiError(await res.json().catch(() => ({})), "Action impossible"));
      return;
    }
    setDetail(null);
    await fetchRows();
  }

  return (
    <section className="admin-section">
      <Panel
        title="Activations live"
        count={rows.length}
        toolbar={<Tabs label="Statut" value={filter} onChange={setFilter} options={FILTERS} />}
      >
        {loading && rows.length === 0 ? (
          <p className="ax-muted ax-pad">Chargement…</p>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="Aucune demande"
            hint="Les plateformes demandent l'activation des paiements réels depuis leur portail."
          />
        ) : (
          <table className="ax-table">
            <thead>
              <tr>
                <th>Plateforme</th>
                <th>Entreprise</th>
                <th>Volume</th>
                <th>Soumise le</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="ax-row"
                  tabIndex={0}
                  onClick={() => openDetail(r.id)}
                  onKeyDown={(e) => e.key === "Enter" && openDetail(r.id)}
                >
                  <td>
                    <EntityCell name={r.platform_name} sub={r.platform_self_signup ? "Inscription en ligne" : r.platform_slug} />
                  </td>
                  <td>
                    <span className="ax-cell-strong">{r.legal_name || "—"}</span>
                    <span className="ax-cell-sub">
                      {r.registration_number || "RCCM —"} · {countryLabel(r.country)}
                    </span>
                  </td>
                  <td className="is-nowrap">{VOLUME_LABELS[r.monthly_volume] ?? (r.monthly_volume || "—")}</td>
                  <td className="is-nowrap">{r.submitted_at ? formatAdminDate(r.submitted_at) : "—"}</td>
                  <td>
                    <StatusPill tone={STATUS[r.status].tone} label={STATUS[r.status].label} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      {detail && (
        <DetailPanel
          wide
          title={detail.platform_name}
          subtitle={detail.legal_name}
          badge={<StatusPill tone={STATUS[detail.status].tone} label={STATUS[detail.status].label} />}
          onClose={() => setDetail(null)}
        >
          <DetailSection title="Entreprise">
            <KeyValues
              rows={[
                { label: "Raison sociale", value: detail.legal_name || "—", strong: true },
                { label: "Forme juridique", value: detail.legal_form || "—" },
                { label: "RCCM", value: detail.registration_number || "—" },
                { label: "NINEA / identifiant fiscal", value: detail.tax_id || "—" },
                { label: "Adresse", value: detail.address || "—" },
                { label: "Pays", value: countryLabel(detail.country) || "—" },
                {
                  label: "Site web",
                  value: detail.website ? (
                    <a href={detail.website} target="_blank" rel="noopener noreferrer">
                      {detail.website}
                    </a>
                  ) : (
                    "—"
                  ),
                },
                { label: "Volume estimé", value: VOLUME_LABELS[detail.monthly_volume] ?? "—" },
              ]}
            />
            <p className="ax-pad" style={{ whiteSpace: "pre-wrap" }}>
              {detail.business_description}
            </p>
          </DetailSection>

          <DetailSection title="Représentant et bénéficiaires effectifs">
            <KeyValues
              rows={[
                { label: "Représentant légal", value: `${detail.representative_name} — ${detail.representative_role}` },
                ...detail.beneficial_owners.map((o, i) => ({
                  label: `Bénéficiaire ${i + 1}`,
                  value: `${o.name} (${o.ownership_percent} %)`,
                })),
              ]}
            />
          </DetailSection>

          <DetailSection title="Versements">
            <KeyValues
              rows={[
                { label: "Opérateur", value: detail.payout_method || "—" },
                {
                  label: "Numéro",
                  value: `${detail.payout_phone || "—"} ${detail.payout_phone_verified ? "· vérifié par SMS" : "· NON vérifié"}`,
                },
              ]}
            />
          </DetailSection>

          <DetailSection title="Pièces justificatives (liens valables 10 min)">
            <ul style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {detail.documents.map((d) => (
                <li key={d.id} style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  <FileText size={16} aria-hidden="true" />
                  <span className="ax-cell-strong">{d.kind_label}</span>
                  {d.url ? (
                    <a href={d.url} target="_blank" rel="noopener noreferrer">
                      {d.original_name}
                    </a>
                  ) : (
                    <span>{d.original_name} (lien indisponible)</span>
                  )}
                  <span className="ax-muted">{sizeLabel(d.size)}</span>
                </li>
              ))}
            </ul>
          </DetailSection>

          <DetailSection title="Contrat et revue">
            <KeyValues
              rows={[
                {
                  label: "Contrat marchand",
                  value: detail.agreement_accepted_at
                    ? `version ${detail.agreement_version}, accepté le ${formatAdminDate(detail.agreement_accepted_at)}`
                    : "—",
                },
                { label: "Soumise le", value: detail.submitted_at ? formatAdminDate(detail.submitted_at) : "—" },
                ...(detail.reviewed_at
                  ? [{ label: "Revue", value: `${formatAdminDate(detail.reviewed_at)} par ${detail.reviewed_by_name || "—"}` }]
                  : []),
                ...(detail.review_note ? [{ label: "Motif du refus", value: detail.review_note }] : []),
              ]}
            />
          </DetailSection>

          {detail.status === "submitted" && (
            <DetailSection title="Décision">
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <textarea
                  className="ax-input"
                  style={{ height: 80, padding: "0.5rem" }}
                  placeholder="Motif du refus (visible par la plateforme)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                {error && (
                  <p className="alert-danger" role="alert">
                    {error}
                  </p>
                )}
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button type="button" className="ax-btn ax-btn--primary" disabled={busy} onClick={() => decide("approve")}>
                    Approuver et activer le live
                  </button>
                  <button type="button" className="ax-btn" disabled={busy || !note.trim()} onClick={() => decide("reject")}>
                    Refuser
                  </button>
                </div>
              </div>
            </DetailSection>
          )}
        </DetailPanel>
      )}
    </section>
  );
}
