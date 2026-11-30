// /home/user/xaalispay/src/components/admin/AdminConnectRiskSection.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { formatCurrency } from "@/lib/utils";
import { handleAdminAuthStatus } from "./AdminDataProvider";
import { AdminConnectPlatformDetail } from "./AdminConnectPlatformDetail";
import { pct, RiskBadge, type PlatformRisk } from "./AdminConnectRisk";
import { EmptyState, EntityCell, Panel } from "./AdminUI";

type RiskRow = PlatformRisk & { platform_id: string; platform_name: string; platform_slug: string; is_active: boolean };

/** Page « Risque » : plateformes live, les plus risquées d'abord. */
export function AdminConnectRiskSection() {
  const router = useRouter();
  const [rows, setRows] = useState<RiskRow[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch("/api/admin/connect/risk").then(async (res) => {
      if (handleAdminAuthStatus(res.status, router, "/admin/connect/risk")) return;
      if (res.ok && !cancelled) setRows(await res.json());
    });
    return () => {
      cancelled = true;
    };
  }, [router, selected]);

  return (
    <section className="admin-section">
      <Panel title="Risque des plateformes live (30 jours)" count={rows?.length}>
        {rows === null ? (
          <p className="ax-muted ax-pad">Chargement…</p>
        ) : rows.length === 0 ? (
          <EmptyState icon={ShieldAlert} title="Aucune plateforme live" hint="Les plateformes apparaissent ici une fois le live activé." />
        ) : (
          <table className="ax-table">
            <thead>
              <tr>
                <th>Plateforme</th>
                <th>Niveau</th>
                <th>Signaux</th>
                <th>Litiges</th>
                <th>Remboursements</th>
                <th>Retraits 24 h</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.platform_id} className="ax-row" tabIndex={0} onClick={() => setSelected(r.platform_id)}
                  onKeyDown={(e) => e.key === "Enter" && setSelected(r.platform_id)}>
                  <td>
                    <EntityCell name={r.platform_name} sub={r.is_active ? r.platform_slug : `${r.platform_slug} · suspendue`} />
                  </td>
                  <td><RiskBadge level={r.level} /></td>
                  <td>{r.flags.map((f) => f.label).join(" · ") || "—"}</td>
                  <td className="is-nowrap">{pct(r.metrics.dispute_rate)}</td>
                  <td className="is-nowrap">{pct(r.metrics.refund_rate)}</td>
                  <td className="is-nowrap admin-mono">{formatCurrency(r.metrics.payouts_last_24h)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
      {selected && <AdminConnectPlatformDetail platformId={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
