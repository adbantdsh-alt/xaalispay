"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { History, KeyRound, LayoutDashboard, ListOrdered, Lock, LogOut, ShieldCheck, Users, Wallet, Webhook } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { isPortalManager, PORTAL_ROLE_LABELS, usePortalAuth } from "@/lib/connect-portal-auth";
import { setPortalMode, type PortalMode } from "@/lib/connect-portal-api-client";
import { usePortalMode } from "./usePortalMode";

const NAV_ITEMS = [
  { href: "/connect/portal", label: "Vue d'ensemble", icon: LayoutDashboard, exact: true },
  { href: "/connect/portal/transactions", label: "Transactions", icon: ListOrdered },
  { href: "/connect/portal/api-keys", label: "Clés API", icon: KeyRound },
  { href: "/connect/portal/webhooks", label: "Webhooks", icon: Webhook },
  // Réservés aux propriétaires/administrateurs (le serveur refuse les autres rôles).
  { href: "/connect/portal/topups", label: "Trésorerie", icon: Wallet, managerOnly: true },
  { href: "/connect/portal/activation", label: "Paiements réels", icon: ShieldCheck, managerOnly: true },
  { href: "/connect/portal/team", label: "Équipe", icon: Users, managerOnly: true },
  { href: "/connect/portal/audit", label: "Journal", icon: History, managerOnly: true },
  { href: "/connect/portal/security", label: "Sécurité", icon: Lock },
];

export function PortalSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = usePortalAuth();
  const mode = usePortalMode();

  // Changer de mode change TOUTES les données affichées : on recharge la page
  // plutôt que de faire refetcher chaque écran.
  const switchMode = (next: PortalMode) => {
    if (next === mode) return;
    setPortalMode(next);
    window.location.reload();
  };

  const handleLogout = async () => {
    await logout();
    router.replace("/connect/portal/login");
  };

  return (
    <aside className="admin-sidebar is-open">
      <div className="admin-sidebar-header">
        <BrandMark size="md" href="/connect/portal" variant="full" light />
      </div>

      {user && (
        <div style={{ padding: "0 1.1rem 0.75rem", color: "rgba(255,255,255,0.65)", fontSize: "0.75rem" }}>
          {user.platform_name}
          <br />
          {user.email} · {PORTAL_ROLE_LABELS[user.role]}
        </div>
      )}

      {user?.platform_live_enabled && (
        <div
          role="group"
          aria-label="Mode des données"
          style={{ display: "flex", gap: "0.35rem", padding: "0 1.1rem 0.9rem" }}
        >
          {(["live", "test"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              aria-pressed={mode === m}
              style={{
                flex: 1,
                padding: "0.3rem 0",
                borderRadius: 8,
                fontSize: "0.75rem",
                fontWeight: 600,
                border: "1px solid rgba(255,255,255,0.25)",
                background: mode === m ? (m === "test" ? "#f59e0b" : "#ffffff") : "transparent",
                color: mode === m ? "#111827" : "rgba(255,255,255,0.75)",
                cursor: "pointer",
              }}
            >
              {m === "live" ? "Live" : "Test"}
            </button>
          ))}
        </div>
      )}

      <nav className="admin-sidebar-nav" aria-label="Sections portail Connect">
        {NAV_ITEMS.filter((item) => !("managerOnly" in item) || isPortalManager(user)).map((item) => {
          const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`admin-sidebar-link ${isActive ? "is-active" : ""}`}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="admin-sidebar-footer">
        <button type="button" className="admin-sidebar-link admin-sidebar-logout" onClick={handleLogout}>
          <LogOut size={18} aria-hidden="true" />
          <span>Déconnexion</span>
        </button>
      </div>
    </aside>
  );
}
