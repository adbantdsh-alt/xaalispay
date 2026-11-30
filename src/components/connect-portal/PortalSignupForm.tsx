// /home/user/xaalispay/src/components/connect-portal/PortalSignupForm.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/ui/BrandMark";
import { extractApiError } from "@/lib/api-client";
import { usePortalAuth } from "@/lib/connect-portal-auth";
import { getApiBaseUrl } from "@/lib/site-url";
import { COUNTRIES } from "@/lib/utils";

const SIGNUP_API = "/api/v1/connect/portal/auth/signup";
const MIN_PASSWORD_LENGTH = 10; // miroir de apps/connect/portal_auth.py

type Status = { enabled: boolean; terms_url: string; terms_version: string };
type Step = "phone" | "code" | "details";

async function postJson(path: string, body: unknown): Promise<{ ok: boolean; data: unknown }> {
  try {
    const res = await fetch(`${getApiBaseUrl()}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return { ok: res.ok, data: res.status === 204 ? {} : await res.json().catch(() => ({})) };
  } catch {
    return { ok: false, data: { error: "Connexion impossible. Vérifiez votre réseau et réessayez." } };
  }
}

/** Inscription self-service : 1) numéro mobile → code SMS, 2) code → ticket,
 * 3) informations de la plateforme + conditions → compte créé en mode test et
 * session ouverte. Les paiements réels sont activés ensuite par XaalisPay. */
export function PortalSignupForm() {
  const router = useRouter();
  const { signup } = usePortalAuth();
  const [status, setStatus] = useState<Status | null>(null);
  const [step, setStep] = useState<Step>("phone");
  const [country, setCountry] = useState("SN");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [ticket, setTicket] = useState("");
  const [form, setForm] = useState({ company: "", contact_name: "", email: "", password: "", website: "" });
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(`${getApiBaseUrl()}${SIGNUP_API}/status`)
      .then((res) => (res.ok ? res.json() : { enabled: false, terms_url: "", terms_version: "" }))
      .catch(() => ({ enabled: false, terms_url: "", terms_version: "" }))
      .then((data: Status) => {
        if (!cancelled) setStatus(data);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const dial = COUNTRIES.find((c) => c.code === country)?.dial ?? "+221";
  const fullPhone = phone.trim().startsWith("+") ? phone.trim() : `${dial}${phone.replace(/^0+/, "").trim()}`;
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const run = async (fn: () => Promise<void>) => {
    setError("");
    setLoading(true);
    try {
      await fn();
    } finally {
      setLoading(false);
    }
  };

  const sendCode = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const { ok, data } = await postJson(`${SIGNUP_API}/otp`, { phone: fullPhone });
      if (!ok) return setError(extractApiError(data, "Envoi du code impossible"));
      setStep("code");
    });
  };

  const verifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const { ok, data } = await postJson(`${SIGNUP_API}/otp/verify`, { phone: fullPhone, code: code.trim() });
      if (!ok) return setError(extractApiError(data, "Code invalide"));
      setTicket((data as { ticket: string }).ticket);
      setStep("details");
    });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const website = form.website.trim();
      const result = await signup({
        company: form.company.trim(),
        contact_name: form.contact_name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: fullPhone,
        ticket,
        country,
        website: website && !/^https?:\/\//.test(website) ? `https://${website}` : website,
        accept_terms: acceptTerms,
      });
      if (!result.ok) return setError(result.error || "Inscription impossible");
      router.replace("/connect/portal");
    });
  };

  return (
    <div className="page-shell animate-fade-in" style={{ padding: "1.5rem 1.25rem" }}>
      <div style={{ marginTop: "2rem", marginBottom: "1.5rem" }}>
        <BrandMark size="lg" />
      </div>

      <div className="animate-fade-up">
        <h1 className="page-hero-title" style={{ fontSize: "2.25rem", letterSpacing: "-0.02em" }}>
          Créer un compte Connect
        </h1>
        <p className="text-muted" style={{ marginTop: "0.5rem" }}>
          Accès immédiat au portail et à des clés de <strong>test</strong> (bac à sable, aucun argent
          réel). Les paiements réels sont activés par XaalisPay après validation de votre plateforme.
        </p>
      </div>

      {status === null && (
        <div className="surface-card mt-6" style={{ display: "flex", justifyContent: "center" }}>
          <div className="spinner" />
        </div>
      )}

      {status && !status.enabled && (
        <div className="surface-card mt-6" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <p>Les inscriptions en ligne ne sont pas encore ouvertes.</p>
          <Link href="/#connect-beta" className="btn-primary" style={{ textAlign: "center" }}>
            Demander un accès
          </Link>
        </div>
      )}

      {status?.enabled && step === "phone" && (
        <form onSubmit={sendCode} className="surface-card mt-6" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="signup-country">
              Pays de la plateforme
            </label>
            <select id="signup-country" className="input-field" value={country} onChange={(e) => setCountry(e.target.value)}>
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="signup-phone">
              Votre numéro mobile ({dial})
            </label>
            <input
              id="signup-phone"
              className="input-field"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="77 123 45 67"
              required
            />
            <p className="text-muted mt-1 text-xs">Un code de vérification vous sera envoyé.</p>
          </div>
          {error && <p className="alert-danger" role="alert">{error}</p>}
          <button type="submit" disabled={loading || !phone.trim()} className="btn-primary">
            {loading ? "Envoi…" : "Recevoir le code"}
          </button>
        </form>
      )}

      {status?.enabled && step === "code" && (
        <form onSubmit={verifyCode} className="surface-card mt-6" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="signup-code">
              Code reçu au {fullPhone}
            </label>
            <input
              id="signup-code"
              className="input-field"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              required
            />
          </div>
          {error && <p className="alert-danger" role="alert">{error}</p>}
          <button type="submit" disabled={loading || code.length !== 6} className="btn-primary">
            {loading ? "Vérification…" : "Vérifier"}
          </button>
          <button type="button" className="btn-secondary" onClick={() => { setStep("phone"); setCode(""); setError(""); }}>
            Changer de numéro
          </button>
        </form>
      )}

      {status?.enabled && step === "details" && (
        <form onSubmit={submit} className="surface-card mt-6" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {(
            [
              ["company", "Nom de la plateforme / entreprise", "text", "organization"],
              ["contact_name", "Votre nom", "text", "name"],
              ["email", "Email professionnel (identifiant du portail)", "email", "email"],
              ["website", "Site web (facultatif)", "text", "url"],
            ] as const
          ).map(([key, label, type, autoComplete]) => (
            <div key={key}>
              <label className="mb-1.5 block text-sm font-medium" htmlFor={`signup-${key}`}>
                {label}
              </label>
              <input
                id={`signup-${key}`}
                className="input-field"
                type={type}
                autoComplete={autoComplete}
                value={form[key]}
                onChange={set(key)}
                required={key !== "website"}
              />
            </div>
          ))}
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="signup-password">
              Mot de passe ({MIN_PASSWORD_LENGTH} caractères minimum)
            </label>
            <input
              id="signup-password"
              className="input-field"
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              value={form.password}
              onChange={set("password")}
              required
            />
          </div>
          <label style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start", fontSize: "0.9rem" }}>
            <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />
            <span>
              J&apos;accepte les{" "}
              {status.terms_url ? (
                <a href={status.terms_url} target="_blank" rel="noopener noreferrer" className="underline">
                  conditions d&apos;utilisation de XaalisPay Connect
                </a>
              ) : (
                "conditions d'utilisation de XaalisPay Connect"
              )}
              .
            </span>
          </label>
          {error && <p className="alert-danger" role="alert">{error}</p>}
          <button
            type="submit"
            disabled={loading || !acceptTerms || form.password.length < MIN_PASSWORD_LENGTH}
            className="btn-primary"
          >
            {loading ? "Création…" : "Créer mon compte"}
          </button>
        </form>
      )}

      <p className="text-muted mt-6 text-sm" style={{ textAlign: "center" }}>
        Déjà un compte ? <Link href="/connect/portal/login" className="underline">Se connecter</Link>
      </p>
    </div>
  );
}
