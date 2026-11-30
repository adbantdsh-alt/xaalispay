// /home/user/xaalispay/src/components/connect-portal/PortalActivationPage.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { extractApiError } from "@/lib/api-client";
import { portalApiFetch } from "@/lib/connect-portal-api-client";
import { MOBILE_MONEY_METHODS, withdrawalMethodsForCountry } from "@/lib/payment-methods";
import { COUNTRIES } from "@/lib/utils";
import { formatPortalDate } from "./portal-types";

const API = "/api/v1/connect/portal/live-activation";

type Owner = { name: string; ownership_percent: number };
type ActivationDocument = { id: string; kind: string; original_name: string; size: number };
type ActivationRequest = {
  id: string;
  status: "draft" | "submitted" | "approved" | "rejected";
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
  beneficial_owners: Owner[];
  payout_method: string;
  payout_phone: string;
  payout_phone_verified: boolean;
  submitted_at: string | null;
  reviewed_at: string | null;
  review_note: string;
  documents: ActivationDocument[];
  missing: string[];
};
type ActivationState = {
  live_enabled: boolean;
  request: ActivationRequest | null;
  agreement_url: string;
  agreement_version: string;
};

const TEXT_FIELDS = [
  ["legal_name", "Raison sociale"],
  ["legal_form", "Forme juridique (SARL, SA, entreprise individuelle…)"],
  ["registration_number", "Numéro RCCM"],
  ["tax_id", "NINEA / identifiant fiscal"],
  ["address", "Adresse du siège"],
  ["website", "Site web"],
  ["representative_name", "Nom du représentant légal"],
  ["representative_role", "Fonction du représentant légal"],
] as const;

const DOCUMENT_KINDS = [
  ["registration", "Registre du commerce (RCCM)", true],
  ["representative_id", "Pièce d'identité du représentant légal", true],
  ["proof_of_address", "Justificatif d'adresse", false],
  ["other", "Autre document", false],
] as const;

// Aligné sur ConnectAccessRequest.Volume (backend).
const VOLUMES = [
  ["lt_1m", "Moins de 1 M FCFA / mois"],
  ["1m_10m", "1 à 10 M FCFA / mois"],
  ["10m_50m", "10 à 50 M FCFA / mois"],
  ["gt_50m", "Plus de 50 M FCFA / mois"],
] as const;

type Form = Omit<ActivationRequest, "id" | "status" | "payout_phone_verified" | "submitted_at" | "reviewed_at" | "review_note" | "documents" | "missing">;

const EMPTY_FORM: Form = {
  legal_name: "", legal_form: "", registration_number: "", tax_id: "", address: "", country: "SN",
  website: "", business_description: "", monthly_volume: "", representative_name: "",
  representative_role: "", beneficial_owners: [], payout_method: "wave", payout_phone: "",
};

function formFrom(req: ActivationRequest | null): Form {
  if (!req) return EMPTY_FORM;
  const form = { ...EMPTY_FORM };
  for (const key of Object.keys(EMPTY_FORM) as (keyof Form)[]) {
    (form as Record<string, unknown>)[key] = req[key] ?? EMPTY_FORM[key];
  }
  return form;
}

/** Demande d'activation des paiements réels (dossier KYB) : brouillon
 * enregistrable, pièces justificatives, numéro de versement vérifié par code,
 * puis soumission à XaalisPay avec acceptation du contrat marchand. */
export function PortalActivationPage() {
  const [state, setState] = useState<ActivationState | null>(null);
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [acceptAgreement, setAcceptAgreement] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "ok"; text: string } | null>(null);

  const apply = useCallback((data: ActivationState) => {
    setState(data);
    setForm(formFrom(data.request));
  }, []);

  useEffect(() => {
    let cancelled = false;
    portalApiFetch(API).then(async (res) => {
      if (res.ok && !cancelled) apply(await res.json());
    });
    return () => {
      cancelled = true;
    };
  }, [apply]);

  const call = async (path: string, init: RequestInit, okText?: string) => {
    setBusy(true);
    setMessage(null);
    const res = await portalApiFetch(`${API}${path}`, init);
    setBusy(false);
    const data = res.status === 204 ? null : await res.json().catch(() => ({}));
    if (!res.ok) {
      setMessage({ kind: "error", text: extractApiError(data, "Action impossible") });
      return false;
    }
    if (data) apply(data as ActivationState);
    if (okText) setMessage({ kind: "ok", text: okText });
    return true;
  };

  const save = () => call("", { method: "PATCH", body: JSON.stringify(form) }, "Brouillon enregistré.");

  const upload = async (kind: string, file: File | undefined) => {
    if (!file) return;
    await save();
    const body = new FormData();
    body.append("kind", kind);
    body.append("file", file);
    await call("/documents", { method: "POST", body }, "Pièce ajoutée.");
  };

  const sendCode = async () => {
    if (!(await save())) return;
    if (await call("/payout-phone/otp", { method: "POST" })) {
      setCodeSent(true);
      setMessage({ kind: "ok", text: "Code envoyé au numéro de versement." });
    }
  };

  const submit = async () => {
    if (!(await save())) return;
    if (await call("/submit", { method: "POST", body: JSON.stringify({ accept_agreement: acceptAgreement }) })) {
      setMessage({ kind: "ok", text: "Demande envoyée à XaalisPay. Vous serez informé de la décision ici." });
    }
  };

  if (!state) return <p className="admin-empty">Chargement…</p>;

  const req = state.request;
  const editable = !state.live_enabled && (!req || req.status === "draft" || req.status === "rejected");
  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));
  const owners = form.beneficial_owners;
  const setOwner = (i: number, patch: Partial<Owner>) =>
    setForm((f) => ({ ...f, beneficial_owners: f.beneficial_owners.map((o, j) => (j === i ? { ...o, ...patch } : o)) }));

  return (
    <div className="admin-section" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <article className="admin-card">
        <h2 className="admin-card-title">Paiements réels (live)</h2>
        {state.live_enabled ? (
          <p>
            <span className="admin-badge good">Activés</span> Vos clés <code>sk_live_…</code> encaissent de l&apos;argent
            réel. Créez-les depuis <Link href="/connect/portal/api-keys">Clés API</Link>.
          </p>
        ) : req?.status === "submitted" ? (
          <p>
            <span className="admin-badge warn">En cours d&apos;examen</span> Demande envoyée le{" "}
            {formatPortalDate(req.submitted_at)}. XaalisPay vérifie votre dossier.
          </p>
        ) : req?.status === "rejected" ? (
          <div className="alert-danger" role="status">
            <strong>Demande refusée</strong> le {formatPortalDate(req.reviewed_at)} : {req.review_note}
            <br />
            Corrigez votre dossier ci-dessous puis envoyez-le à nouveau.
          </div>
        ) : (
          <p className="text-muted">
            Votre plateforme fonctionne en mode test. Pour encaisser de l&apos;argent réel, complétez ce dossier :
            XaalisPay le vérifie puis active vos clés live.
          </p>
        )}
      </article>

      {/* Retour d'action affiché en haut et collant : visible quelle que soit
          la carte (pièces, numéro, envoi) d'où l'action est partie. */}
      {message && (
        <p
          className={message.kind === "error" ? "alert-danger" : "admin-hint-banner"}
          role={message.kind === "error" ? "alert" : "status"}
          style={{ position: "sticky", top: "0.5rem", zIndex: 5 }}
        >
          {message.text}
        </p>
      )}

      {editable && (
        <>
          <article className="admin-card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <h2 className="admin-card-title">Entreprise et représentant légal</h2>
            {TEXT_FIELDS.map(([key, label]) => (
              <div key={key}>
                <label className="mb-1.5 block text-sm font-medium" htmlFor={`act-${key}`}>
                  {label}
                </label>
                <input id={`act-${key}`} className="input-field" value={form[key]} onChange={set(key)} />
              </div>
            ))}
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="act-country">Pays</label>
              <select id="act-country" className="input-field" value={form.country} onChange={set("country")}>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.flag} {c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="act-volume">Volume mensuel estimé</label>
              <select id="act-volume" className="input-field" value={form.monthly_volume} onChange={set("monthly_volume")}>
                <option value="">Choisir…</option>
                {VOLUMES.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium" htmlFor="act-desc">Description de l&apos;activité</label>
              <textarea
                id="act-desc"
                className="input-field"
                rows={3}
                value={form.business_description}
                onChange={set("business_description")}
                placeholder="Ce que vous vendez, à qui, et comment Connect est utilisé."
              />
            </div>
          </article>

          <article className="admin-card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <h2 className="admin-card-title">Bénéficiaires effectifs (personnes détenant 25 % ou plus)</h2>
            {owners.map((o, i) => (
              <div key={i} className="admin-filters" style={{ alignItems: "flex-end" }}>
                <input
                  aria-label={`Nom du bénéficiaire ${i + 1}`}
                  className="input-field input-compact"
                  placeholder="Nom complet"
                  value={o.name}
                  onChange={(e) => setOwner(i, { name: e.target.value })}
                />
                <input
                  aria-label={`Part du bénéficiaire ${i + 1} en %`}
                  className="input-field input-compact"
                  type="number"
                  min={1}
                  max={100}
                  value={o.ownership_percent || ""}
                  onChange={(e) => setOwner(i, { ownership_percent: Number(e.target.value) })}
                  style={{ maxWidth: 110 }}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setForm((f) => ({ ...f, beneficial_owners: f.beneficial_owners.filter((_, j) => j !== i) }))}
                >
                  Retirer
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn-secondary"
              disabled={owners.length >= 10}
              onClick={() => setForm((f) => ({ ...f, beneficial_owners: [...f.beneficial_owners, { name: "", ownership_percent: 0 }] }))}
            >
              Ajouter un bénéficiaire
            </button>
          </article>

          <article className="admin-card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <h2 className="admin-card-title">Destination des versements</h2>
            <div className="admin-filters" style={{ alignItems: "flex-end" }}>
              <select aria-label="Opérateur" className="input-field input-compact" value={form.payout_method} onChange={set("payout_method")}>
                {/* Opérateurs de retrait du pays (mêmes règles que les retraits vendeur). */}
                {withdrawalMethodsForCountry(form.country).map((id) => (
                  <option key={id} value={id}>
                    {MOBILE_MONEY_METHODS.find((m) => m.id === id)?.name ?? id}
                  </option>
                ))}
              </select>
              <input
                aria-label="Numéro de versement"
                className="input-field input-compact"
                type="tel"
                placeholder="+221 77 123 45 67"
                value={form.payout_phone}
                onChange={set("payout_phone")}
              />
              {req?.payout_phone_verified && req.payout_phone && form.payout_phone === req.payout_phone ? (
                <span className="admin-badge good">Vérifié</span>
              ) : (
                <button type="button" className="btn-secondary" disabled={busy || !form.payout_phone} onClick={sendCode}>
                  Recevoir le code
                </button>
              )}
            </div>
            {codeSent && !req?.payout_phone_verified && (
              <div className="admin-filters" style={{ alignItems: "flex-end" }}>
                <input
                  aria-label="Code reçu"
                  className="input-field input-compact"
                  inputMode="numeric"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                />
                <button
                  type="button"
                  className="btn-primary"
                  disabled={busy || code.length !== 6}
                  onClick={() => call("/payout-phone/verify", { method: "POST", body: JSON.stringify({ code }) }, "Numéro vérifié.")}
                >
                  Vérifier
                </button>
              </div>
            )}
          </article>

          <article className="admin-card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <h2 className="admin-card-title">Pièces justificatives (PDF, JPEG, PNG — 5 Mo max)</h2>
            {DOCUMENT_KINDS.map(([kind, label, required]) => {
              const docs = req?.documents.filter((d) => d.kind === kind) ?? [];
              return (
                <div key={kind}>
                  <label className="mb-1.5 block text-sm font-medium" htmlFor={`doc-${kind}`}>
                    {label}
                    {required ? " *" : ""}
                  </label>
                  {docs.map((d) => (
                    <p key={d.id} style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                      <span>{d.original_name}</span>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={busy}
                        onClick={() => call(`/documents/${d.id}`, { method: "DELETE" }, "Pièce retirée.")}
                      >
                        Retirer
                      </button>
                    </p>
                  ))}
                  <input
                    id={`doc-${kind}`}
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    disabled={busy}
                    onChange={(e) => {
                      upload(kind, e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </div>
              );
            })}
          </article>

          <article className="admin-card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <h2 className="admin-card-title">Envoi du dossier</h2>
            {req?.status === "draft" && req.missing.length > 0 && (
              <p className="text-muted">Il manque encore : {req.missing.join(", ")}.</p>
            )}
            <label style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
              <input type="checkbox" checked={acceptAgreement} onChange={(e) => setAcceptAgreement(e.target.checked)} />
              <span>
                J&apos;accepte le{" "}
                {state.agreement_url ? (
                  <a href={state.agreement_url} target="_blank" rel="noopener noreferrer" className="underline">
                    contrat marchand XaalisPay Connect
                  </a>
                ) : (
                  "contrat marchand XaalisPay Connect"
                )}{" "}
                (version {state.agreement_version}) et certifie l&apos;exactitude des informations fournies.
              </span>
            </label>
            <div className="admin-filters">
              <button type="button" className="btn-secondary" disabled={busy} onClick={save}>
                Enregistrer le brouillon
              </button>
              <button type="button" className="btn-primary" disabled={busy || !acceptAgreement} onClick={submit}>
                Envoyer à XaalisPay
              </button>
            </div>
          </article>
        </>
      )}

    </div>
  );
}
