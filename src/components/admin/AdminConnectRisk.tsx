// /home/user/xaalispay/src/components/admin/AdminConnectRisk.tsx
"use client";

import { formatCurrency } from "@/lib/utils";
import { KeyValues, StatusPill, type Tone } from "./AdminUI";

/** Miroir de apps/adminpanel/connect_risk.py. */
export type RiskLevel = "ok" | "watch" | "alert";
export type RiskFlag = { code: string; label: string; value: number | null; threshold: number | null; critical: boolean };
export type PlatformRisk = {
  window_days: number;
  level: RiskLevel;
  flags: RiskFlag[];
  metrics: {
    funded_count: number;
    funded_volume: number;
    dispute_rate: number | null;
    refund_rate: number | null;
    payment_failure_rate: number | null;
    payments_initiated: number;
    payouts_last_24h: number;
    payouts_daily_average: number;
    payout_spike_ratio: number | null;
    topups_7d?: number;
    payouts_7d?: number;
    payout_phones_7d?: number;
  };
};

const LEVEL: Record<RiskLevel, { label: string; tone: Tone }> = {
  ok: { label: "Normal", tone: "good" },
  watch: { label: "À surveiller", tone: "warn" },
  alert: { label: "Alerte", tone: "bad" },
};

export const pct = (v: number | null) => (v == null ? "—" : `${(v * 100).toFixed(1)} %`);

function flagValue(flag: RiskFlag): string {
  if (flag.value == null) return flag.code === "payout_spike_ratio" ? "aucun historique" : "";
  if (flag.code === "payout_spike_ratio") return `×${flag.value} (seuil ×${flag.threshold})`;
  return `${pct(flag.value)} (seuil ${pct(flag.threshold)})`;
}

export function RiskBadge({ level }: { level: RiskLevel }) {
  return <StatusPill tone={LEVEL[level].tone} label={LEVEL[level].label} />;
}

/** Bloc détaillé : signaux puis indicateurs (30 jours, données live). */
export function RiskDetails({ risk }: { risk: PlatformRisk }) {
  const m = risk.metrics;
  return (
    <>
      {risk.flags.length > 0 && (
        <ul className="ax-list" style={{ marginBottom: "0.75rem" }}>
          {risk.flags.map((f) => (
            <li key={f.code}>
              <span className="ax-list-main">
                <span className="ax-list-title">{f.label}</span>
                <span className="ax-list-sub">{flagValue(f)}</span>
              </span>
              <StatusPill tone={f.critical ? "bad" : f.code === "new_platform" ? "info" : "warn"} label={f.critical ? "Critique" : "Signal"} />
            </li>
          ))}
        </ul>
      )}
      <KeyValues
        rows={[
          { label: `Transactions financées (${risk.window_days} j)`, value: `${m.funded_count} · ${formatCurrency(m.funded_volume)}` },
          { label: "Taux de litige", value: pct(m.dispute_rate) },
          { label: "Taux de remboursement", value: pct(m.refund_rate) },
          { label: "Taux d'échec de paiement", value: `${pct(m.payment_failure_rate)} sur ${m.payments_initiated} paiement(s)` },
          {
            label: "Retraits 24 h / moyenne journalière",
            value: `${formatCurrency(m.payouts_last_24h)} / ${formatCurrency(m.payouts_daily_average)}`,
          },
          {
            label: "Recharges / retraits (7 j)",
            value: `${formatCurrency(m.topups_7d ?? 0)} / ${formatCurrency(m.payouts_7d ?? 0)} vers ${m.payout_phones_7d ?? 0} numéro(s)`,
          },
        ]}
      />
    </>
  );
}
