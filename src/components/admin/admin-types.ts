import type { DisputeMedia, DisputeResponsibleParty, DisputeType, OrderStatus } from "@/lib/types";

/** Forme directe de la réponse Django GET /api/admin/overview (snake_case,
 * pas d'adaptateur ici — vue admin propre à ces composants, sans homologue
 * dans src/lib/types.ts à respecter). */
export interface OverviewData {
  sellers_count: number;
  /** Vendeurs inscrits ces 7 derniers jours. */
  sellers_new_7d: number;
  /** Remboursements acheteurs à vérifier : échoués + anciens jamais envoyés. */
  refunds_to_review: { count: number; amount: number };
  products_count: number;
  orders_count: number;
  orders_by_status: Record<string, number>;
  payouts_by_status: Record<string, number>;
  balances: {
    escrow_total: number;
    available_total: number;
    blocked_total: number;
    paid_out_total: number;
  };
  open_disputes_count: number;
  revenue: {
    buyer_protection_fees_total: number;
    seller_commissions_total: number;
    affiliate_commissions_total: number;
    bictorys_fees_estimated_total: number;
    net_profit: number;
  };
  paid_today_count: number;
  gmv_today: number;
  gmv_total: number;
  payout_volume_total: number;
}

export interface PayoutRow {
  id: string;
  sellerUsername: string;
  sellerName: string;
  amount: number;
  method: string;
  phone: string;
  status: string;
  failureReason?: string;
  createdAt: string;
}

export interface DisputeRow {
  id: string;
  orderNumber: string;
  slug: string;
  sellerId: string;
  sellerUsername: string;
  sellerName: string;
  sellerPhone: string | null;
  productName: string;
  clientName: string;
  clientPhone: string;
  clientAddress: string | null;
  status: OrderStatus;
  total: number;
  buyerProtectionFee: number;
  paymentMethod?: string;
  paidAt?: string;
  clientDeliveryConfirmedAt?: string;
  disputeType: DisputeType;
  disputeTypeLabel: string;
  responsibleParty: DisputeResponsibleParty;
  disputeOpenedAt?: string;
  sellerResponseDeadlineAt?: string;
  disputeReason: string;
  disputeMedia: DisputeMedia[];
  /** Renseignés une fois le litige tranché (historique). */
  resolvedAt?: string;
  resolutionAction?: DisputeResolutionAction;
  refundAmount?: number;
  resolutionNote: string;
  resolvedByName?: string;
  autoResolved: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DisputeResolutionAction = "release_full" | "refund_full" | "split";

export interface AnalyticsDayPoint {
  date: string; // YYYY-MM-DD
  orders_count: number;
  gmv: number;
  buyer_protection_fees: number;
  seller_commissions: number;
  affiliate_commissions: number;
  bictorys_fees_estimated: number;
  net_profit: number;
  payout_volume: number;
  new_sellers: number;
}

export interface AnalyticsTimeseriesData {
  days: AnalyticsDayPoint[];
}

export interface AnalyticsWindowMetrics {
  orders_count: number;
  gmv: number;
  buyer_protection_fees: number;
  seller_commissions: number;
  affiliate_commissions: number;
  bictorys_fees_estimated: number;
  net_profit: number;
  payout_volume: number;
  new_sellers: number;
}

export interface AnalyticsSummaryData {
  today: AnalyticsWindowMetrics;
  last_7_days: AnalyticsWindowMetrics;
  last_30_days: AnalyticsWindowMetrics;
  all_time: AnalyticsWindowMetrics;
}

export interface SellerBalanceSummary {
  escrowBalance: number;
  availableBalance: number;
  blockedBalance: number;
  paidOutBalance: number;
}

export interface SellerRow {
  id: number;
  username: string;
  businessName: string;
  displayName: string;
  phone: string;
  email: string | null;
  isActive: boolean;
  createdAt: string;
  ordersCount: number;
  lifetimeGmv: number;
  balance: SellerBalanceSummary;
}

/** Page Commandes admin (GET /api/admin/orders, toutes commandes tous
 * vendeurs) — contrairement à OrderSummaryRow (embarquée dans la fiche
 * vendeur, où l'identité du vendeur est déjà connue par le contexte), cette
 * ligne inclut l'identité du vendeur. Contrairement à DisputeRow, le litige
 * (dispute) est optionnel : la plupart des commandes n'en ont pas. */
export interface OrderRow {
  id: string;
  orderNumber: string;
  slug: string;
  sellerUsername: string;
  sellerBusinessName: string;
  sellerPhone: string | null;
  productName: string;
  clientName: string;
  clientPhone: string;
  clientAddress: string | null;
  status: OrderStatus;
  total: number;
  buyerProtectionFee: number;
  sellerCommission: number | null;
  paymentMethod?: string;
  paidAt?: string;
  deliveryValidatedAt?: string;
  protectionEndsAt?: string;
  createdAt: string;
  dispute?: {
    disputeTypeLabel: string;
    reason: string;
    openedAt?: string;
  };
}

/** Forme allégée d'une commande dans la fiche détail vendeur — contrairement
 * à DisputeRow, le litige (dispute*) est optionnel : la plupart des
 * commandes récentes n'en ont pas. */
export interface OrderSummaryRow {
  id: string;
  orderNumber: string;
  slug: string;
  productName: string;
  clientName: string;
  clientPhone: string;
  status: OrderStatus;
  total: number;
  paymentMethod?: string;
  paidAt?: string;
  disputeTypeLabel?: string;
  disputeReason?: string;
  createdAt: string;
}

export interface ReferredBy {
  username: string;
  businessName: string;
  createdAt: string;
}

export interface ReferralRow {
  id: string;
  username: string;
  businessName: string;
  displayName: string;
  createdAt: string;
  boostExpiresAt: string;
  isBoosted: boolean;
  lifetimeGmv: number;
  commissionEarnedTotal: number;
}

/** Page Affiliation admin — une ligne par parrain avec agrégats de tous ses
 * filleuls (GET /api/admin/affiliates/referrers). */
export interface ReferrerGroupRow {
  referrerId: number;
  referrerUsername: string;
  referrerBusinessName: string;
  referralCount: number;
  boostedCount: number;
  totalCommission: number;
  totalLifetimeGmv: number;
  latestBoostExpiresAt: string;
}

/** Détail filleul par filleul dans le modal — même forme que ReferralRow +
 * identité du parrain (GET /api/admin/affiliates?referrer_id=X). */
export interface AffiliateRow {
  id: string;
  referrerUsername: string;
  referrerBusinessName: string;
  username: string;
  businessName: string;
  displayName: string;
  createdAt: string;
  boostExpiresAt: string;
  isBoosted: boolean;
  lifetimeGmv: number;
  commissionEarnedTotal: number;
}

export interface ApprovedAffiliateRow {
  id: number;
  username: string;
  businessName: string;
  phone: string;
  referralCount: number;
  totalCommission: number;
  approvedAt: string | null;
}

export interface AffiliateApplicationRow {
  id: number;
  sellerUsername: string;
  sellerBusinessName: string;
  motivation: string;
  channel: string;
  status: "pending" | "approved" | "rejected";
  adminNote: string;
  createdAt: string;
}

export interface AffiliateProgramSummary {
  totalReferrals: number;
  boostedCount: number;
  lifetimeCount: number;
  commissionsPaidTotal: number;
}

export interface SellerDetail {
  profile: SellerRow & {
    role: string;
    payoutMethod?: string;
    payoutPhone?: string;
    autoPayoutEnabled: boolean;
    autoPayoutMode?: string;
  };
  lifetime: { ordersCount: number; lifetimeGmv: number };
  productsCount: number;
  products: { id: number; name: string; price: number; active: boolean; ordersCount: number; createdAt: string }[];
  recentOrders: OrderSummaryRow[];
  recentPayouts: PayoutRow[];
  disputes: OrderSummaryRow[];
  referredBy: ReferredBy | null;
  referralsMade: ReferralRow[];
}

export interface ProductRow {
  id: number;
  name: string;
  price: number;
  active: boolean;
  sellerUsername: string;
  sellerBusinessName: string;
  ordersCount: number;
  createdAt: string;
}

export interface ConnectBalanceSummary {
  escrow_total: number;
  available_total: number;
  blocked_total: number;
  paid_out_total: number;
}

/** Jamais fusionné : `platform_own` est la commission Connect d'une
 * plateforme (son compte PLATFORM_REVENUE) — PAS son revenu total, une
 * plateforme peut avoir d'autres revenus hors Connect (abonnements…)
 * structurellement invisibles ici. `merchants` est l'argent de tiers
 * (marchands/bénéficiaires) en séquestre chez elle, jamais le sien. */
export interface ConnectSplitBalances {
  platform_own: ConnectBalanceSummary;
  merchants: ConnectBalanceSummary;
}

/** XaalisPay Connect (GET /api/admin/connect/*) — plateformes tierces
 * intégrées (CopyX…), toujours affiché séparément du revenu natif
 * (OverviewData/AnalyticsDayPoint ci-dessus) : xaalispay_fee_total est une
 * commission perçue sur des transactions Connect, jamais buyer_protection_fee
 * ni seller_commission de l'app mobile/web. */
export interface ConnectOverviewData {
  platforms_count: number;
  active_platforms_count: number;
  transactions_count: number;
  transactions_by_status: Record<string, number>;
  platform_balances: ConnectSplitBalances;
  revenue: {
    xaalispay_fee_total: number;
    /** Coût PSP réel (tarif Bictorys par transaction) des encaissements et
     * retraits Connect — net_revenue = xaalispay_fee_total − ce montant. */
    bictorys_fees_total: number;
    net_revenue: number;
    treasury_available_balance: number;
    /** Réellement retirable : solde comptable − frais Bictorys Connect
     * (prélevés sur le compte commun, absents du ledger). */
    treasury_withdrawable: number;
    treasury_paid_out_balance: number;
    treasury_escrow_balance: number;
    treasury_blocked_balance: number;
  };
  gmv_total: number;
}

export interface ConnectAnalyticsDayPoint {
  date: string; // YYYY-MM-DD
  transactions_count: number;
  gmv: number;
  xaalispay_fee_revenue: number;
  bictorys_fees: number;
  net_revenue: number;
}

export interface ConnectAnalyticsWindowMetrics {
  transactions_count: number;
  gmv: number;
  xaalispay_fee_revenue: number;
  bictorys_fees: number;
  net_revenue: number;
}

export interface ConnectAnalyticsSummaryData {
  today: ConnectAnalyticsWindowMetrics;
  last_7_days: ConnectAnalyticsWindowMetrics;
  last_30_days: ConnectAnalyticsWindowMetrics;
  all_time: ConnectAnalyticsWindowMetrics;
}

export interface ConnectPlatformRow {
  id: string;
  name: string;
  slug: string;
  country: string;
  currency: string;
  xaalispayFeePercent: string;
  xaalispayPayoutFeePercent: string;
  isActive: boolean;
  transactionsCount: number;
  revenueTotal: number;
  bictorysFeesTotal: number;
  netRevenue: number;
  ownAvailableBalance: number;
  merchantAvailableBalance: number;
  createdAt: string;
}

export interface ConnectTransactionRow {
  id: string;
  platformName: string;
  externalRef: string | null;
  amount: number;
  currency: string;
  status: string;
  applicationFee: number;
  xaalispayFee: number;
  createdAt: string;
  releasedAt?: string;
}

export interface ConnectPayoutRow {
  id: string;
  account: string;
  amount: number;
  netAmount: number;
  xaalispayFee: number;
  method: string;
  phone: string;
  country: string;
  status: string;
  failureReason: string;
  createdAt: string;
}

export interface ConnectPlatformDetail {
  platform: {
    id: string;
    name: string;
    slug: string;
    country: string;
    currency: string;
    xaalispayFeePercent: string;
    xaalispayPayoutFeePercent: string;
    isActive: boolean;
    liveEnabled: boolean;
    selfSignup: boolean;
    createdAt: string;
  };
  /** Indicateurs de risque 30 j (voir AdminConnectRisk.tsx). */
  risk: import("./AdminConnectRisk").PlatformRisk;
  recentAuditEvents: { action: string; target: string; actor_email: string; created_at: string }[];
  recentTopups: { id: string; amount: number; status: string; created_by_email: string; created_at: string }[];
  balances: ConnectSplitBalances;
  revenueTotal: number;
  bictorysFeesTotal: number;
  netRevenue: number;
  accountsCount: number;
  recentTransactions: ConnectTransactionRow[];
  recentPayouts: ConnectPayoutRow[];
}

export function connectPayoutStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: "En attente",
    processing: "En cours",
    succeeded: "Réussi",
    failed: "Échoué",
  };
  return labels[status] ?? status;
}

export function connectTransactionStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending_payment: "En attente de paiement",
    funded: "Financée",
    partially_released: "Partiellement libérée",
    released: "Libérée",
    refunded: "Remboursée",
    disputed: "En litige",
    cancelled: "Annulée",
  };
  return labels[status] ?? status;
}

export type StaffRole = "super_admin" | "dispute_manager";

export const TEAM_ROLE_LABELS: Record<StaffRole, string> = {
  super_admin: "Admin",
  dispute_manager: "Gestionnaire de litiges",
};

export interface TeamMemberRow {
  id: number;
  email: string | null;
  displayName: string;
  role: StaffRole;
  isActive: boolean;
  createdAt: string;
}

export interface TeamMemberDetail extends TeamMemberRow {
  mustChangePassword: boolean;
  tempPassword: string | null;
}

export function activeStatusClass(isActive: boolean) {
  return isActive ? "good" : "neutral";
}

export function isDisputeOverdue(row: DisputeRow): boolean {
  if (!row.sellerResponseDeadlineAt || row.responsibleParty !== "vendeur") return false;
  return new Date(row.sellerResponseDeadlineAt).getTime() < Date.now();
}

export function formatAdminDate(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Date sans heure, avec l'année — pour les échéances longues (palier 1 %). */
export function formatAdminDay(iso?: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

/** Sous-titre du palier d'affiliation : la date ne concerne QUE le palier
 * 1 % ; une fois terminé, le 0,25 % est à vie (sans échéance). */
export function boostTierDetail(isBoosted: boolean, boostExpiresAt?: string | null) {
  return isBoosted
    ? `1 % jusqu'au ${formatAdminDay(boostExpiresAt)}, puis 0,25 % à vie`
    : `À vie · palier 1 % terminé le ${formatAdminDay(boostExpiresAt)}`;
}

export function adminStatusClass(status: string) {
  if (status === "failed" || status === "dispute" || status === "refunded") return "bad";
  if (status === "succeeded" || status === "released") return "good";
  if (status === "pending" || status === "paid") return "warn";
  if (status === "processing") return "neutral";
  return "neutral";
}

const PAYOUT_STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  processing: "En traitement",
  succeeded: "Réussi",
  failed: "Échoué",
};

/** Labels FR pour les statuts de retrait (vocabulaire distinct des statuts
 * de commande — voir ORDER_STATUS_LABELS dans @/lib/types pour ceux-là). */
export function payoutStatusLabel(status: string): string {
  return PAYOUT_STATUS_LABELS[status] ?? status;
}
