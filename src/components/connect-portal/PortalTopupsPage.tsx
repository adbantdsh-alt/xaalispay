// /home/user/xaalispay/src/components/connect-portal/PortalTopupsPage.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { extractApiError } from "@/lib/api-client";
import { portalApiFetch } from "@/lib/connect-portal-api-client";
import { formatCurrency } from "@/lib/utils";
import { formatPortalDate } from "./portal-types";
import { usePortalMode } from "./usePortalMode";

const API = "/api/v1/connect";

type Summary = {
  livemode: boolean;
  available_balance: number;
  topup_max_amount: number | null;
  topup_monthly_limit: number | null;
  month_to_date: number;
  topups_allowed: boolean;
};
type Topup = {
  id: string;
  status: "pending" | "succeeded" | "failed";
  amount: number;
  xaalispay_fee: number;
  net_amount: number;
  created_by_email: string;
  created_at: string;
};
type Account = { id: string; external_ref: string | null; display_name: string; kind: string };

const STATUS: Record<Topup["status"], { label: string; tone: string }> = {
  pending: { label: "En attente de paiement", tone: "warn" },
  succeeded: { label: "Créditée", tone: "good" },
  failed: { label: "Échouée", tone: "bad" },
};

/** Lit ?topup=…&sandbox=1 au retour d'un paiement de test (après le montage). */
function sandboxTopupFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  return params.get("sandbox") === "1" ? params.get("topup") : null;
}

/** Trésorerie de la plateforme : recharge (pour financer promos, cashback,
 * bonus…) puis crédit de ses comptes connectés. Propriétaire/administrateur. */
export function PortalTopupsPage() {
  const mode = usePortalMode();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [topups, setTopups] = useState<Topup[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [credit, setCredit] = useState({ account: "", amount: "", reason: "" });
  const [sandboxTopup, setSandboxTopup] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "ok"; text: string } | null>(null);

  const load = useCallback(async () => {
    const [s, t, a] = await Promise.all([
      portalApiFetch(`${API}/topups/summary`),
      portalApiFetch(`${API}/topups`),
      portalApiFetch(`${API}/accounts`),
    ]);
    if (s.ok) setSummary(await s.json());
    if (t.ok) setTopups(await t.json());
    if (a.ok) setAccounts(((await a.json()) as Account[]).filter((acc) => acc.kind !== "platform_revenue"));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement initial + retour de paiement de test
    setSandboxTopup(sandboxTopupFromUrl());
    load();
  }, [load]);

  const post = async (path: string, body: unknown) => {
    setBusy(true);
    setMessage(null);
    const res = await portalApiFetch(`${API}${path}`, { method: "POST", body: JSON.stringify(body) });
    setBusy(false);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMessage({ kind: "error", text: extractApiError(data, "Action impossible") });
      return null;
    }
    return data as Record<string, unknown>;
  };

  const startTopup = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = await post("/topups", { amount: Number(amount), payer: { phone: phone.trim() } });
    if (data?.checkout_url) window.location.href = String(data.checkout_url);
  };

  const simulate = async (outcome: "succeeded" | "failed") => {
    if (!sandboxTopup) return;
    const data = await post(`/topups/${sandboxTopup}/simulate-payment`, { outcome });
    if (!data) return;
    setSandboxTopup(null);
    window.history.replaceState(null, "", window.location.pathname);
    setMessage({ kind: "ok", text: outcome === "succeeded" ? "Recharge créditée (simulation)." : "Recharge échouée (simulation)." });
    await load();
  };

  const sendCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = await post(`/accounts/${credit.account}/credits`, { amount: Number(credit.amount), reason: credit.reason.trim() });
    if (!data) return;
    setCredit({ account: "", amount: "", reason: "" });
    setMessage({ kind: "ok", text: "Compte crédité." });
    await load();
  };

  const remaining = summary?.topup_monthly_limit != null ? Math.max(summary.topup_monthly_limit - summary.month_to_date, 0) : null;

  return (
    <div className="admin-section" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {message && (
        <p className={message.kind === "error" ? "alert-danger" : "admin-hint-banner"} role={message.kind === "error" ? "alert" : "status"}>
          {message.text}
        </p>
      )}

      {sandboxTopup && mode === "test" && (
        <div className="admin-hint-banner" style={{ flexDirection: "column", alignItems: "flex-start", gap: "0.5rem" }}>
          <span className="admin-hint-strong">Paiement de test : choisissez son issue.</span>
          <div className="admin-filters">
            <button type="button" className="btn-primary" disabled={busy} onClick={() => simulate("succeeded")}>
              Simuler un paiement réussi
            </button>
            <button type="button" className="btn-secondary" disabled={busy} onClick={() => simulate("failed")}>
              Simuler un échec
            </button>
          </div>
        </div>
      )}

      <article className="admin-card">
        <h2 className="admin-card-title">Trésorerie {mode === "test" ? "(test)" : ""}</h2>
        {!summary ? (
          <p className="admin-empty">Chargement…</p>
        ) : (
          <div className="admin-filters" style={{ gap: "2rem" }}>
            <div>
              <span className="text-muted text-sm">Disponible</span>
              <div className="admin-mono" style={{ fontSize: "1.5rem", fontWeight: 700 }}>{formatCurrency(summary.available_balance)}</div>
            </div>
            <div>
              <span className="text-muted text-sm">Plafond par recharge</span>
              <div className="admin-mono">{summary.topup_max_amount != null ? formatCurrency(summary.topup_max_amount) : "—"}</div>
            </div>
            <div>
              <span className="text-muted text-sm">Encore rechargeable ce mois-ci</span>
              <div className="admin-mono">{remaining != null ? formatCurrency(remaining) : "—"}</div>
            </div>
          </div>
        )}
      </article>

      <article className="admin-card">
        <h2 className="admin-card-title">Recharger</h2>
        {summary && !summary.topups_allowed ? (
          <p className="text-muted">Les recharges réelles seront possibles une fois les paiements réels activés (page « Paiements réels »).</p>
        ) : (
          <>
            <form onSubmit={startTopup} className="admin-filters" style={{ alignItems: "flex-end" }}>
              <div>
                <label className="mb-1.5 block text-sm font-medium" htmlFor="topup-amount">Montant (F CFA)</label>
                <input id="topup-amount" className="input-field input-compact" inputMode="numeric" value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} required />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium" htmlFor="topup-phone">Numéro qui paie (mobile money)</label>
                <input id="topup-phone" className="input-field input-compact" type="tel" placeholder="+221 77 123 45 67"
                  value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
              <button type="submit" className="btn-primary" disabled={busy || !amount || !phone.trim()}>Payer</button>
            </form>
            <p className="text-muted mt-2 text-sm">
              Les frais d&apos;encaissement XaalisPay sont déduits : la trésorerie reçoit le montant net.
              {mode === "test" && " Mode test : aucun argent réel, l'issue du paiement est simulée."}
            </p>
          </>
        )}
      </article>

      <article className="admin-card">
        <h2 className="admin-card-title">Créditer un compte</h2>
        <p className="text-muted text-sm">
          Promo, cashback, bonus… : transfère un montant de votre trésorerie vers un de vos comptes connectés, qui
          peut ensuite le retirer. Par API : <code>POST /accounts/{"{id}"}/credits</code>.
        </p>
        <form onSubmit={sendCredit} className="admin-filters" style={{ alignItems: "flex-end", marginTop: "0.5rem" }}>
          <select aria-label="Compte à créditer" className="input-field input-compact" value={credit.account}
            onChange={(e) => setCredit((c) => ({ ...c, account: e.target.value }))} required>
            <option value="">Choisir un compte…</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.display_name}{a.external_ref ? ` (${a.external_ref})` : ""}</option>
            ))}
          </select>
          <input aria-label="Montant à créditer" className="input-field input-compact" inputMode="numeric" placeholder="Montant"
            value={credit.amount} onChange={(e) => setCredit((c) => ({ ...c, amount: e.target.value.replace(/\D/g, "") }))} required />
          <input aria-label="Motif" className="input-field input-compact" placeholder="Motif (ex. Promo Tabaski)"
            value={credit.reason} onChange={(e) => setCredit((c) => ({ ...c, reason: e.target.value }))} required />
          <button type="submit" className="btn-primary" disabled={busy || !credit.account || !credit.amount || !credit.reason.trim()}>
            Créditer
          </button>
        </form>
      </article>

      <article className="admin-card">
        <h2 className="admin-card-title">Recharges</h2>
        {topups.length === 0 ? (
          <p className="admin-empty">Aucune recharge.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Date</th><th>Montant</th><th>Frais</th><th>Net crédité</th><th>Par</th><th>Statut</th></tr>
              </thead>
              <tbody>
                {topups.map((t) => (
                  <tr key={t.id}>
                    <td>{formatPortalDate(t.created_at)}</td>
                    <td className="admin-mono">{formatCurrency(t.amount)}</td>
                    <td className="admin-mono">{formatCurrency(t.xaalispay_fee)}</td>
                    <td className="admin-mono">{formatCurrency(t.net_amount)}</td>
                    <td>{t.created_by_email || "Clé API"}</td>
                    <td><span className={`admin-badge ${STATUS[t.status].tone}`}>{STATUS[t.status].label}</span></td>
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
