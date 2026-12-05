import type { Metadata } from "next";
import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { CopyButton } from "@/components/ui/CopyButton";

export const metadata: Metadata = buildPageMetadata({
  title: "Documentation Connect",
  description:
    "Guide d'intégration XaalisPay Connect : Platform, commissions scindées, authentification, webhooks, code de livraison, erreurs et exemples curl.",
  path: "/connect/docs",
  noIndex: true,
});

function Code({
  lang,
  id,
  copyText,
  children,
}: {
  lang: string;
  id?: string;
  copyText?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="docs-code" id={id}>
      <div className="docs-code-head">
        <span className="docs-code-lang">{lang}</span>
        {copyText ? <CopyButton text={copyText} className="btn-ghost" /> : null}
      </div>
      <pre>{children}</pre>
    </div>
  );
}

function Callout({
  kind,
  title,
  children,
}: {
  kind: "info" | "warn" | "danger";
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`docs-callout docs-callout-${kind}`}>
      {title ? <strong>{title}</strong> : null}
      {children}
    </div>
  );
}

const roundingPy = `import math
frais = math.floor(montant * taux + 0.5)`;

const roundingJs = `// Math.round() de JavaScript arrondit déjà les .5 vers le haut pour les
// nombres positifs — identique à la formule ci-dessus, rien à changer.
const frais = Math.round(montant * taux);`;

const sigPy = `import hashlib, hmac, time

def verify(secret: str, signature_header: str, raw_body: bytes, tolerance_seconds: int = 300) -> bool:
    parts = dict(p.split("=", 1) for p in signature_header.split(","))
    timestamp, v1 = parts["t"], parts["v1"]
    if abs(time.time() - int(timestamp)) > tolerance_seconds:
        return False  # rejoue trop ancien
    expected = hmac.new(
        secret.encode(), f"{timestamp}.{raw_body.decode()}".encode(), hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, v1)`;

const sigJs = `const crypto = require("crypto");

function verify(secret, signatureHeader, rawBody, toleranceSeconds = 300) {
  const parts = Object.fromEntries(signatureHeader.split(",").map((p) => p.split("=")));
  const { t: timestamp, v1 } = parts;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > toleranceSeconds) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(\`\${timestamp}.\${rawBody.toString()}\`)
    .digest("hex");
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(v1));
}`;

const exAccount = `curl -X POST $XAALISPAY_API/api/v1/connect/accounts \\
  -H "Authorization: Bearer $SK" -H "Content-Type: application/json" \\
  -d '{"external_ref":"merchant-1","display_name":"Boutique Adba","kind":"merchant"}'`;

const exTxnNoCharge = `curl -X POST $XAALISPAY_API/api/v1/connect/transactions \\
  -H "Authorization: Bearer $SK" -H "Content-Type: application/json" \\
  -H "X-Idempotency-Key: order-42-attempt-1" \\
  -d '{
    "amount": 10000,
    "beneficiary": "merchant-1",
    "application_fee": 1000,
    "release_policy": "manual",
    "external_ref": "order-42",
    "payer": {"name": "Awa", "phone": "+221770000000"},
    "initiate_charge": false
  }'`;

const exOperators = `curl $XAALISPAY_API/api/v1/connect/operators?country=SN \\
  -H "Authorization: Bearer $SK"`;

const exTxnCharge = `curl -X POST $XAALISPAY_API/api/v1/connect/transactions \\
  -H "Authorization: Bearer $SK" -H "Content-Type: application/json" \\
  -d '{
    "amount": 10000,
    "beneficiary": "merchant-1",
    "application_fee": 1000,
    "release_policy": "on_funding",
    "external_ref": "order-43",
    "payer": {"name": "Issa", "phone": "+22670123456"},
    "payment_method": "wave",
    "initiate_charge": true
  }'`;

const exTxnOrangeOtp = `curl -X POST $XAALISPAY_API/api/v1/connect/transactions \\
  -H "Authorization: Bearer $SK" -H "Content-Type: application/json" \\
  -d '{
    "amount": 10000,
    "beneficiary": "merchant-1",
    "release_policy": "on_funding",
    "external_ref": "order-44",
    "payer": {"name": "Aya", "phone": "+2250701234567"},
    "payment_method": "orange",
    "otp": "482913",
    "initiate_charge": true
  }'`;

const exWebhookRegister = `curl -X POST $XAALISPAY_API/api/v1/connect/webhook-endpoints \\
  -H "Authorization: Bearer $SK" -H "Content-Type: application/json" \\
  -d '{"url":"https://api.votre-plateforme.com/webhooks/xaalispay"}'`;

const exPayout = `curl -X POST $XAALISPAY_API/api/v1/connect/accounts/b5013175-dcfa-4e9b-bb29-c29f4e6f4ce4/payouts \\
  -H "Authorization: Bearer $SK" -H "Content-Type: application/json" \\
  -d '{"amount": 8850}'`;

const exAccountPatch = `curl -X PATCH $XAALISPAY_API/api/v1/connect/accounts/317b47db-c715-4d1d-bad5-39bffe5cbbff \\
  -H "Authorization: Bearer $SK" -H "Content-Type: application/json" \\
  -d '{"display_name":"Boutique Adba (Dakar)","payout_method":"wave","payout_phone":"+221770000000"}'`;

const exTxnSplits = `curl -X POST $XAALISPAY_API/api/v1/connect/transactions \\
  -H "Authorization: Bearer $SK" -H "Content-Type: application/json" \\
  -d '{
    "amount": 10000,
    "splits": [
      {"account": "merchant-1", "amount": 6000},
      {"account": "merchant-2", "amount": 2850}
    ],
    "application_fee": 1000,
    "release_policy": "manual",
    "external_ref": "order-campaign-1"
  }'`;

const exSplitRelease = `curl -X POST $XAALISPAY_API/api/v1/connect/transactions/{id}/release \\
  -H "Authorization: Bearer $SK" -H "Content-Type: application/json" \\
  -d '{"split_releases": [{"split": 3, "amount": 3000}]}'`;

const exDispute = `curl -X POST $XAALISPAY_API/api/v1/connect/transactions/{id}/dispute \\
  -H "Authorization: Bearer $SK"`;

const exReturn = `curl $XAALISPAY_API/api/v1/connect/pay/caa2fc15-22b3-4e08-b42b-f37c09173158/return`;

export default function ConnectDocsPage() {
  return (
    <div className="docs-shell">
      <aside className="docs-sidebar">
        <div className="docs-brand">
          <span className="docs-brand-name">XaalisPay</span>
          <span className="docs-brand-tag">Connect</span>
        </div>
        <div className="docs-status">
          Vérifié contre <code>apps/connect/</code> · MAJ 2026-10-28
          <br />
          Référence de champs : <code>/api/schema/swagger-ui/</code>
        </div>
        <nav className="docs-nav">
          <div className="docs-nav-group">
            <div className="docs-nav-label">Démarrer</div>
            <a href="#apercu">Aperçu</a>
            <a className="docs-nav-sub" href="#faq-simple-paiement">Paiement simple, sans séquestre ?</a>
            <a href="#demarrage">Démarrage rapide</a>
            <a className="docs-nav-sub" href="#platform">La Platform</a>
            <a className="docs-nav-sub" href="#comptes-connectes">Comptes — types &amp; PATCH</a>
            <a className="docs-nav-sub" href="#frais-financement">Frais — financement</a>
            <a className="docs-nav-sub" href="#frais-retrait">Frais — retrait</a>
            <a className="docs-nav-sub" href="#arrondi">Règle d&apos;arrondi</a>
            <a className="docs-nav-sub" href="#flux">Flux d&apos;intégration</a>
            <a className="docs-nav-sub" href="#after-delay">Filet — after_delay</a>
            <a className="docs-nav-sub" href="#split-releases">Libération partielle</a>
            <a className="docs-nav-sub" href="#statuts">Cycle de vie &amp; statuts</a>
            <a className="docs-nav-sub" href="#mode-test">Mode test (bac à sable)</a>
            <a className="docs-nav-sub" href="#tresorerie">Recharge &amp; crédits</a>
          </div>
          <div className="docs-nav-group">
            <div className="docs-nav-label">Référence</div>
            <a href="#authentification">Authentification</a>
            <a className="docs-nav-sub" href="#cles-api">Clés API</a>
            <a className="docs-nav-sub" href="#portail">Portail self-serve</a>
            <a className="docs-nav-sub" href="#equipe">Équipe &amp; sécurité</a>
            <a href="#webhooks">Webhooks</a>
            <a className="docs-nav-sub" href="#signature">Vérifier la signature</a>
            <a className="docs-nav-sub" href="#evenements">Catalogue d&apos;événements</a>
            <a href="#code-livraison">Code de livraison</a>
            <a href="#litige">Litige (dispute)</a>
            <a href="#erreurs">Erreurs &amp; limites</a>
          </div>
          <div className="docs-nav-group">
            <div className="docs-nav-label">Pratique</div>
            <a href="#exemples">Exemples curl</a>
          </div>
        </nav>
      </aside>

      <main className="docs-main">
        <section className="docs-section" id="apercu">
          <div className="docs-eyebrow">XaalisPay Connect</div>
          <h1 className="docs-h1">Documentation d&apos;intégration</h1>
          <p className="docs-lede">
            XaalisPay Connect est la brique de paiement séquestre (escrow) branchable de
            XaalisPay, façon Stripe Connect : votre plateforme pilote la création, le
            financement, la libération, le remboursement et le litige de transactions
            séquestre via une API REST, sans réimplémenter la logique de séquestre
            elle-même.
          </p>

          {/* Source unique de vérité pour l'onboarding : les autres docs (dont
              xaalispay-backend/docs/connect/*.md) renvoient ici via #onboarding. */}
          <div id="onboarding" style={{ scrollMarginTop: "1.5rem" }}>
          <Callout kind="info" title="Onboarding">
            Créez votre compte sur <Link href="/connect/portal/signup">/connect/portal/signup</Link>{" "}
            (numéro mobile vérifié par code, acceptation des conditions d&apos;utilisation) : vous
            accédez aussitôt au portail et créez vos clés <code>sk_test_…</code> pour intégrer
            en <a href="#mode-test">mode test</a>. Les paiements réels (clés{" "}
            <code>sk_live_…</code>) sont activés par XaalisPay après validation de votre
            plateforme. Si l&apos;inscription en ligne n&apos;est pas encore ouverte, demandez un
            accès : XaalisPay crée votre plateforme et vous transmet vos accès.
          </Callout>
          </div>

          <h3 className="docs-h3">Dans cette page</h3>
          <ul>
            <li>
              <a href="#demarrage">Démarrage rapide</a> — la <code>Platform</code>, mode
              test/live, le modèle de commission scindé.
            </li>
            <li>
              <a href="#authentification">Authentification</a> — clés API, portail self-serve.
            </li>
            <li>
              <a href="#statuts">Cycle de vie et statuts</a> — tous les <code>status</code> d&apos;une
              transaction et comment récupérer l&apos;état courant.
            </li>
            <li>
              <a href="#webhooks">Webhooks</a> — signature HMAC, catalogue d&apos;événements, retry.
            </li>
            <li>
              <a href="#code-livraison">Code de livraison</a> —{" "}
              <code>release_policy=on_delivery_code</code>.
            </li>
            <li>
              <a href="#erreurs">Erreurs et limites de débit</a>.
            </li>
            <li>
              <a href="#exemples">Exemples de bout en bout</a> — curl, vérifiés contre l&apos;API réelle.
            </li>
          </ul>

          <Callout kind="warn" title="Opérateurs mobile money">
            <code>GET /operators?country=SN</code> renvoie la liste blanche opérateur/pays — à
            interroger avant de proposer un choix d&apos;opérateur à votre client plutôt que de
            la deviner ou la dupliquer (voir <a href="#exemples">exemples §5</a>), elle évolue
            indépendamment.
          </Callout>

          <Callout kind="warn" title="Pays du paiement = pays du numéro du payeur">
            Le paiement est créé dans le pays de l&apos;indicatif de <code>payer.phone</code> (pays
            du portefeuille mobile money), <strong>pas</strong> dans le pays de votre plateforme ni
            celui de livraison : un acheteur en <code>+226</code> paie en Wave/Orange/Moov
            Burkina, même chez un marchand sénégalais. Un compte Wave Burkina ne peut pas régler
            un lien Wave Sénégal (l&apos;app Wave affiche « Checkout failed »). Envoyez donc
            toujours <code>payer.phone</code> en E.164 et proposez les opérateurs de{" "}
            <code>GET /operators?country=</code>
            <em>pays de ce numéro</em>. Le champ <code>country</code> n&apos;est qu&apos;un repli
            quand <code>payer.phone</code> est absent.
          </Callout>
        </section>

        <section className="docs-section" id="faq-simple-paiement">
          <h2 className="docs-h2">Puis-je l&apos;utiliser comme un simple paiement, sans séquestre ?</h2>
          <Callout kind="info">
            Oui. Créez <strong>une seule</strong> <code>ConnectedAccount</code> représentant
            votre propre plateforme, créez vos transactions avec <code>beneficiary</code>{" "}
            pointant vers ce compte et <code>release_policy=on_funding</code> : les fonds
            passent en <code>escrow</code> puis en <code>available</code>{" "}
            <strong>dans le même appel webhook</strong> — le résultat pratique est celui d&apos;une
            passerelle de paiement classique.
          </Callout>
          <p>Trois points faciles à manquer :</p>
          <ul>
            <li>
              Un <code>beneficiary</code> (compte connecté) reste <strong>obligatoire</strong>,
              même pour une seule plateforme qui s&apos;auto-encaisse — il n&apos;existe aucun
              moyen de créer une transaction sans au moins un compte connecté.
            </li>
            <li>
              Les frais s&apos;appliquent <strong>toujours</strong> : <code>xaalispay_fee</code>{" "}
              (1,5&nbsp;% au financement) et le frais payout (3,5&nbsp;% au retrait). Il
              n&apos;existe aucun mode gratuit/passthrough.
            </li>
            <li>
              Comptablement, chaque transaction continue de traverser le séquestre — c&apos;est
              seulement instantané avec <code>on_funding</code>, jamais court-circuité.
            </li>
          </ul>
        </section>

        <section className="docs-section" id="demarrage">
          <div className="docs-eyebrow">Démarrage rapide</div>
          <h2 className="docs-h2" id="platform">
            Qu&apos;est-ce qu&apos;une <code>Platform</code> ?
          </h2>
          <p>
            Une <code>Platform</code> est votre tenant Connect — l&apos;entité qui pilote
            l&apos;escrow via l&apos;API (création de transactions, comptes, release/refund/
            dispute). Chaque transaction, compte connecté, clé API et endpoint webhook
            appartient à une <code>Platform</code> et n&apos;est jamais visible d&apos;une autre
            plateforme.
          </p>
          <p>Une <code>Platform</code> porte trois réglages qui déterminent l&apos;économie de chaque transaction et de chaque retrait :</p>
          <ul>
            <li>
              <code>xaalispay_fee_percent</code> — la part que XaalisPay prélève{" "}
              <strong>au financement</strong>. Taux fixe, identique pour toutes les plateformes
              connectées : <strong>1,5&nbsp;%</strong>. Non négociable, rien à configurer.
            </li>
            <li>
              <code>xaalispay_payout_fee_percent</code> — la part que XaalisPay prélève{" "}
              <strong>au retrait</strong>, sur chaque payout. Taux fixe : <strong>3,5&nbsp;%</strong>.
            </li>
            <li>
              Son propre compte de trésorerie, qui reçoit votre <code>application_fee</code>{" "}
              (votre commission, définie transaction par transaction).
            </li>
          </ul>
          <p>
            XaalisPay facture donc en <strong>deux temps</strong>, chacun au moment où son
            propre coût de traitement (Bictorys) est réellement engagé : une petite part au
            financement, une part plus importante au retrait — plutôt qu&apos;un taux unique
            prélevé d&apos;un coup à la création.
          </p>

          <h3 className="docs-h3">Onboarding</h3>
          <p>
            Voir <a href="#onboarding">Onboarding</a> en haut de page, puis{" "}
            <a href="#authentification">Authentification</a> pour l&apos;usage des clés API.
          </p>
          <h2 className="docs-h2" id="mode-test">Mode test (bac à sable)</h2>
          <p>
            Une clé <code>sk_test_…</code> travaille dans un <strong>bac à sable</strong> : même
            API, mêmes URLs, mais <strong>aucun argent réel</strong>. Aucun appel n&apos;est fait au
            prestataire de paiement ni à l&apos;opérateur SMS ; paiements et retraits sont simulés.
          </p>
          <ul>
            <li>
              <strong>Données séparées</strong> : comptes, transactions et endpoints webhook créés
              avec une clé test ne sont visibles qu&apos;avec une clé test (et inversement pour le
              live). Un même <code>external_ref</code> peut exister dans les deux modes. Chaque
              objet porte <code>&quot;livemode&quot;: true | false</code>, de même que le corps de
              chaque webhook.
            </li>
            <li>
              <strong>Clés live</strong> : une plateforme reçoit d&apos;abord des clés test. Les
              clés <code>sk_live_…</code> ne fonctionnent qu&apos;une fois le live activé par
              XaalisPay (sinon <code>403</code> « Mode live non activé »).
            </li>
            <li>
              <strong>Portail</strong> : l&apos;en-tête <code>X-XaalisPay-Mode: test | live</code>{" "}
              choisit le mode affiché ; par défaut, live si votre plateforme est activée, sinon test.
            </li>
          </ul>

          <h3 className="docs-h3">Paiement simulé — numéros de test</h3>
          <p>
            Avec <code>initiate_charge: true</code>, la transaction reçoit un{" "}
            <code>checkout_url</code> de test et <code>payment_provider: &quot;sandbox&quot;</code>.
            L&apos;issue dépend de la <strong>fin du numéro</strong> <code>payer.phone</code> et
            arrive quelques secondes plus tard, avec les mêmes webhooks qu&apos;en live :
          </p>
          <div className="docs-table-wrap">
            <table className="docs-table">
              <thead>
                <tr><th>Numéro se terminant par</th><th>Résultat</th></tr>
              </thead>
              <tbody>
                <tr><td>n&apos;importe quoi d&apos;autre</td><td>Paiement réussi → <code>funded</code> (<code>transaction.funded</code>)</td></tr>
                <tr><td><code>0001</code></td><td>Paiement refusé → <code>cancelled</code> (<code>transaction.payment_failed</code>)</td></tr>
                <tr><td><code>0002</code></td><td>Reste en <code>pending_payment</code> jusqu&apos;à un appel à <code>simulate-payment</code></td></tr>
              </tbody>
            </table>
          </div>
          <p>Pour forcer l&apos;issue d&apos;une transaction de test (clé test uniquement, <code>404</code> en live) :</p>
          <Code lang="bash">{`curl -X POST $XAALISPAY_API/api/v1/connect/transactions/$TXN_ID/simulate-payment \\
  -H "Authorization: Bearer $SK" -H "Content-Type: application/json" \\
  -d '{"outcome": "succeeded"}'   # ou "failed"`}</Code>
          <p>
            <strong>Retraits de test</strong> : réussis immédiatement (<code>payout.succeeded</code>),
            sauf numéro de versement se terminant par <code>0001</code> (échec simulé, solde
            recrédité, <code>payout.failed</code>). <strong>Code de livraison</strong> : aucun SMS
            n&apos;est envoyé en test ; lisez le code dans <code>delivery_code</code>.
          </p>

          <h2 className="docs-h2" id="tresorerie">Recharge de trésorerie et crédits</h2>
          <p>
            Pour financer une offre (promo, cashback, bonus…), votre plateforme peut{" "}
            <strong>recharger sa trésorerie</strong> par mobile money, puis{" "}
            <strong>créditer ses comptes connectés</strong> (vos utilisateurs), qui retirent ensuite
            normalement. Réservé aux propriétaires/administrateurs dans le portail et aux clés ayant le
            scope <code>funds:write</code>.
          </p>
          <div className="docs-table-wrap">
            <table className="docs-table">
              <thead><tr><th>Endpoint</th><th>Description</th></tr></thead>
              <tbody>
                <tr><td><span className="docs-method docs-method-post">POST</span><code>/topups</code></td><td><code>{"{amount, payer: {phone, name}, payment_method?, otp?, success_url?, error_url?}"}</code> → recharge + <code>checkout_url</code> à ouvrir pour payer.</td></tr>
                <tr><td><span className="docs-method docs-method-get">GET</span><code>/topups</code>, <code>/topups/{"{id}"}</code></td><td>Recharges du mode courant (<code>pending</code>, <code>succeeded</code>, <code>failed</code>).</td></tr>
                <tr><td><span className="docs-method docs-method-get">GET</span><code>/topups/summary</code></td><td>Solde disponible de la trésorerie, plafonds, montant rechargé ce mois-ci.</td></tr>
                <tr><td><span className="docs-method docs-method-post">POST</span><code>/accounts/{"{id}"}/credits</code></td><td><code>{"{amount, reason, external_ref?, metadata?}"}</code> — crédite le compte depuis la trésorerie. Un <code>external_ref</code> déjà utilisé rend le crédit existant (200) sans redébiter.</td></tr>
              </tbody>
            </table>
          </div>
          <ul>
            <li>Les <strong>frais d&apos;encaissement</strong> XaalisPay s&apos;appliquent à la recharge : la trésorerie reçoit le montant net (<code>net_amount</code>).</li>
            <li><strong>Plafonds</strong> par recharge et par mois ; les recharges réelles demandent l&apos;activation des paiements réels.</li>
            <li>Un crédit est refusé si la trésorerie est insuffisante, et ne peut viser que vos propres comptes, du même mode (test/live).</li>
            <li><strong>Mode test</strong> : recharge simulée (mêmes numéros de test que les paiements), <code>POST /topups/{"{id}"}/simulate-payment</code> pour forcer l&apos;issue.</li>
            <li>Événements webhook : <code>topup.succeeded</code>, <code>topup.failed</code>, <code>account.credited</code>.</li>
          </ul>

          <h3 className="docs-h3" id="tresorerie-parcours">Parcours type d&apos;une promo</h3>
          <p>
            <strong>Votre utilisateur final n&apos;a rien à faire chez XaalisPay</strong> : il n&apos;y a
            ni compte ni interface. C&apos;est votre plateforme qui pilote tout, et l&apos;argent arrive
            simplement sur son mobile money.
          </p>
          <ol>
            <li><strong>Recharger la trésorerie</strong> (<code>POST /topups</code>, ou page « Trésorerie » du portail).</li>
            <li>
              <strong>Créer un compte connecté pour chaque utilisateur à récompenser</strong> (<code>POST /accounts</code>)
              avec votre identifiant (<code>external_ref</code>) et son numéro mobile money — y compris pour
              des acheteurs, si la promo leur est destinée.
            </li>
            <li><strong>Créditer le compte</strong> (<code>POST /accounts/{"{id}"}/credits</code>), avec un <code>external_ref</code> propre à la promo × utilisateur pour ne jamais créditer deux fois.</li>
            <li><strong>Déclencher le retrait</strong> vers son mobile money (<code>POST /accounts/{"{id}"}/payouts</code>).</li>
          </ol>
          <Code lang="bash">{`# 2. Compte de l'utilisateur (une seule fois)
curl -X POST $XAALISPAY_API/api/v1/connect/accounts \\
  -H "Authorization: Bearer $SK" -H "Content-Type: application/json" \\
  -d '{"external_ref": "user-42", "display_name": "Awa", "kind": "merchant",
       "payout_method": "wave", "payout_phone": "+221771234567"}'

# 3. Crédit de 500 F pour la promo
curl -X POST $XAALISPAY_API/api/v1/connect/accounts/$ACCOUNT_ID/credits \\
  -H "Authorization: Bearer $SK" -H "Content-Type: application/json" \\
  -d '{"amount": 500, "reason": "Promo Tabaski", "external_ref": "tabaski-user-42"}'

# 4. Retrait vers son Wave
curl -X POST $XAALISPAY_API/api/v1/connect/accounts/$ACCOUNT_ID/payouts \\
  -H "Authorization: Bearer $SK" -H "Content-Type: application/json" \\
  -d '{"amount": 500}'`}</Code>
          <p>
            <strong>Portail ou API ?</strong> La page « Trésorerie » du portail permet de recharger et de
            créditer à la main (geste ponctuel, test). Pour une promo à grande échelle, appelez l&apos;API
            depuis votre serveur. Les frais de retrait habituels s&apos;appliquent à l&apos;étape 4.
          </p>

          <h2 className="docs-h2" id="comptes-connectes">Comptes connectés — types, hiérarchie et mise à jour</h2>
          <p>Un compte connecté (<code>ConnectedAccount</code>) porte un <code>kind</code> :</p>
          <div className="docs-table-wrap">
            <table className="docs-table">
              <thead><tr><th><code>kind</code></th><th>Usage</th></tr></thead>
              <tbody>
                <tr><td><code>merchant</code></td><td>Cas par défaut — un marchand/bénéficiaire classique (CopyX : une boutique).</td></tr>
                <tr><td><code>beneficiary</code></td><td>Synonyme sémantique de <code>merchant</code> pour un usage non-marchand (ex. un bailleur, un créateur).</td></tr>
                <tr><td><code>platform_revenue</code></td><td>Trésorerie interne d&apos;une <code>Platform</code> (créé automatiquement) — vous n&apos;en créez jamais un vous-même.</td></tr>
                <tr><td><code>sub_platform</code></td><td>Sous-plateforme dans une hiérarchie multi-niveaux (ex. une agence qui gère elle-même des bénéficiaires).</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            Le champ <code>parent</code> porte cette hiérarchie multi-niveaux :
          </p>
          <ul>
            <li><code>Platform</code> (vous)</li>
            <li><code>sub_platform</code> (une agence)</li>
            <li><code>beneficiary</code> (le bénéficiaire final)</li>
          </ul>
          <p>
            Un usage mono-niveau (CopyX : un marchand direct) laisse <code>parent</code> à{" "}
            <code>null</code> — c&apos;est le cas le plus courant, <code>parent</code> n&apos;est
            utile que si vous représentez vous-même une hiérarchie à plusieurs échelons dans
            XaalisPay Connect plutôt que dans votre propre base.
          </p>

          <h3 className="docs-h3" id="comptes-patch">Mettre à jour un compte (<code>PATCH /accounts/{"{id}"}</code>)</h3>
          <Code lang="bash" copyText={exAccountPatch}>{exAccountPatch}</Code>
          <p>
            Seuls <code>display_name</code>, <code>payout_method</code>, <code>payout_phone</code>,{" "}
            <code>status</code> et <code>metadata</code> sont modifiables — <code>kind</code>,{" "}
            <code>external_ref</code> et <code>parent</code> sont figés à la création. Envoyez
            uniquement les champs que vous voulez changer ; une valeur invalide pour{" "}
            <code>status</code> ou <code>payout_method</code> renvoie <code>400</code>.
          </p>

          <h2 className="docs-h2" id="frais-financement">
            Au financement
          </h2>
          <p>
            Sur chaque transaction, le montant payé par l&apos;acheteur (<code>amount</code>) se
            répartit en trois parts, prélevées à la source, avant tout versement :
          </p>
          <Code lang="formule">
            amount = xaalispay_fee + application_fee + Σ(splits vers vos bénéficiaires)
          </Code>
          <ul>
            <li>
              <code>xaalispay_fee</code> — la part de XaalisPay (composante payin), calculée
              automatiquement : <code>amount × xaalispay_fee_percent</code>. Vous ne
              l&apos;envoyez jamais dans la requête.
            </li>
            <li>
              <code>application_fee</code> — votre commission, fixée par vous, transaction par
              transaction.
            </li>
            <li>Le reste va à votre/vos bénéficiaire(s).</li>
          </ul>
          <p>
            Exemple chiffré (utilisé dans nos propres tests) : <code>amount = 10 000</code> FCFA,{" "}
            <code>application_fee = 1 000</code> FCFA (10&nbsp;%) :
          </p>
          <div className="docs-fee-row">
            <div className="docs-fee-part docs-fee-house">
              <div className="docs-fee-amt">150 FCFA</div>
              <div className="docs-fee-who">
                xaalispay_fee (1,5&nbsp;% de 10&nbsp;000)
                <br />→ trésorerie XaalisPay
              </div>
            </div>
            <div className="docs-fee-part docs-fee-you">
              <div className="docs-fee-amt">1 000 FCFA</div>
              <div className="docs-fee-who">
                application_fee
                <br />→ votre trésorerie plateforme
              </div>
            </div>
            <div className="docs-fee-part docs-fee-merchant">
              <div className="docs-fee-amt">8 850 FCFA</div>
              <div className="docs-fee-who">
                le reste
                <br />→ compte connecté désigné
              </div>
            </div>
          </div>
          <Callout kind="warn" title="Validation à la création">
            L&apos;acheteur paie exactement <code>amount</code> — jamais de frais ajoutés au
            paiement. Si <code>xaalispay_fee + application_fee + Σ splits ≠ amount</code>,
            l&apos;API renvoie <code>400</code>. Vous n&apos;avez jamais à calculer{" "}
            <code>xaalispay_fee</code> vous-même : fixez <code>amount</code>,{" "}
            <code>application_fee</code> et vos <code>splits</code>/<code>beneficiary</code>,
            l&apos;API calcule et vérifie le reste.
          </Callout>

          <h2 className="docs-h2" id="frais-retrait">
            Au retrait — nouveau
          </h2>
          <p>
            Contrairement au financement, <strong>le retrait n&apos;est pas gratuit</strong> :
            quand un compte connecté retire ses fonds <code>available</code> (
            <code>POST /accounts/{"{id}"}/payouts</code>), XaalisPay prélève{" "}
            <code>xaalispay_payout_fee_percent</code> (3,5&nbsp;%) sur le montant demandé, avant
            d&apos;envoyer le reste à l&apos;opérateur mobile money :
          </p>
          <Code lang="formule">
            net_amount = amount − xaalispay_fee <span className="docs-code-dim"># frais PAYOUT, distinct du frais payin ci-dessus</span>
          </Code>
          <p>Sur les 8&nbsp;850 FCFA <code>available</code> de l&apos;exemple ci-dessus, un retrait de la totalité donne :</p>
          <div className="docs-table-wrap">
            <table className="docs-table">
              <thead>
                <tr>
                  <th>Champ (réponse <code>POST /payouts</code>)</th>
                  <th>Valeur</th>
                  <th>Signification</th>
                </tr>
              </thead>
              <tbody>
                <tr><td><code>amount</code></td><td>8 850 FCFA</td><td>Montant demandé (débité de <code>available</code> en entier)</td></tr>
                <tr><td><code>xaalispay_fee</code></td><td>310 FCFA</td><td>3,5&nbsp;% de 8 850, arrondi — prélevé par XaalisPay</td></tr>
                <tr><td><code>net_amount</code></td><td>8 540 FCFA</td><td><strong>Ce qui est réellement envoyé</strong> à l&apos;opérateur mobile money</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            Le frais n&apos;est prélevé — et le montant crédité à XaalisPay — <strong>qu&apos;une
            fois le retrait confirmé réussi</strong> côté Bictorys, jamais à la simple demande :
            un retrait qui échoue est intégralement recrédité, sans aucun frais.
          </p>

          <h2 className="docs-h2" id="arrondi">Règle d&apos;arrondi</h2>
          <p>
            Il n&apos;existe pas d&apos;endpoint de prévisualisation : la seule façon
            d&apos;obtenir un <code>xaalispay_fee</code> exact est de créer une vraie
            transaction ou un vrai payout. Pour le calculer côté vous avant d&apos;appeler
            l&apos;API, reproduisez cette formule — un arrondi au plus proche, moitié arrondie
            vers le haut (jamais l&apos;arrondi bancaire de Python <code>round()</code>, qui
            arrondirait <code>0.5</code> vers le pair le plus proche, parfois vers le bas) :
          </p>
          <Code lang="python" copyText={roundingPy}>{roundingPy}</Code>
          <Code lang="javascript" copyText={roundingJs}>{roundingJs}</Code>
          <p>
            Exemple : 8850 × 0,035 = 309,75 → 309,75 + 0,5 = 310,25 → floor(310,25) = 310 (le{" "}
            <code>xaalispay_fee</code> ci-dessus). Un calcul qui ne suit pas cette règle peut
            diverger d&apos;1 FCFA sur les montants tombant pile sur <code>,5</code> —
            l&apos;API reste dans tous les cas la seule source de vérité.
          </p>

          <h2 className="docs-h2" id="flux">Flux type — produit numérique</h2>
          <p>Libération immédiate, dès le financement.</p>
          <ol className="docs-steps">
            <li>
              <span className="docs-step-num">1</span>
              <div className="docs-step-body">
                <span className="docs-step-title">Créer le compte connecté</span>
                <p>Une fois, réutilisé ensuite par <code>external_ref</code> — <code>POST /accounts</code>.</p>
              </div>
            </li>
            <li>
              <span className="docs-step-num">2</span>
              <div className="docs-step-body">
                <span className="docs-step-title">Créer la transaction</span>
                <p><code>POST /transactions</code> avec <code>release_policy=on_funding</code> et <code>initiate_charge=true</code> → l&apos;API renvoie un <code>checkout_url</code> (lien de paiement Bictorys).</p>
              </div>
            </li>
            <li>
              <span className="docs-step-num">3</span>
              <div className="docs-step-body">
                <span className="docs-step-title">Rediriger l&apos;acheteur</span>
                <p>Vers <code>checkout_url</code>. Après paiement, Bictorys le renvoie sur la page de retour XaalisPay (<code>/connect/pay/{"{id}"}</code>), qui redirige vers <strong>votre</strong> <code>success_url</code>/<code>error_url</code>.</p>
              </div>
            </li>
            <li>
              <span className="docs-step-num">4</span>
              <div className="docs-step-body">
                <span className="docs-step-title">Financement + libération immédiate</span>
                <p>Dès confirmation côté Bictorys, XaalisPay finance puis libère immédiatement — vos bénéficiaires voient les fonds passer en <code>available</code>.</p>
              </div>
            </li>
          </ol>

          <h3 className="docs-h3" id="pay-return">L&apos;API derrière la page de retour</h3>
          <p>
            La page <code>/connect/pay/{"{id}"}</code> (celle qui reçoit l&apos;acheteur après
            Bictorys) s&apos;appuie sur une API JSON publique, sans authentification :
          </p>
          <Code lang="http" copyText={exReturn}>
            {`GET /api/v1/connect/pay/{id}/return

{ "status": "released", "success_url": "https://...", "error_url": "" }`}
          </Code>
          <Callout kind="info">
            Aucune donnée sensible n&apos;est exposée (pas de montant, pas de payeur, pas de
            splits) — c&apos;est le navigateur de l&apos;acheteur qui appelle cet endpoint, il
            n&apos;a pas de clé API. <code>success_url</code>/<code>error_url</code> sont
            exactement celles fournies à la création de la transaction, chaîne vide si jamais
            fournies.
          </Callout>

          <h2 className="docs-h2" id="flux-physique">Flux type — produit physique</h2>
          <p>Deux politiques de libération selon que vous avez un signal de livraison fiable :</p>
          <ul>
            <li><code>release_policy=manual</code> — vous appelez vous-même <code>POST /transactions/{"{id}"}/release</code> quand votre système confirme la livraison.</li>
            <li><code>release_policy=on_delivery_code</code> — XaalisPay gère la confirmation via un code à 4 chiffres. Voir <a href="#code-livraison">Code de livraison</a>.</li>
            <li><code>release_policy=after_delay</code> — filet de sécurité générique : la transaction se libère <strong>automatiquement</strong> <code>hold_window_minutes</code> minutes après le financement, sans validation de votre part ni de l&apos;acheteur.</li>
          </ul>

          <h3 className="docs-h3" id="after-delay"><code>hold_window_minutes</code> — n&apos;a d&apos;effet qu&apos;avec <code>after_delay</code></h3>
          <p>
            <code>hold_window_minutes</code> (fourni à la création, ou résolu depuis{" "}
            <code>Platform.default_hold_window_minutes</code> si omis) fixe{" "}
            <code>auto_release_at = funded_at + hold_window_minutes</code> pour une transaction{" "}
            <code>after_delay</code> — un sweep XaalisPay libère alors automatiquement la
            transaction à cette échéance si vous n&apos;avez rien fait entre-temps.
          </p>
          <Callout kind="warn">
            Une valeur strictement positive est <strong>obligatoire</strong> pour cette policy
            (400 sinon) ; ce champ n&apos;a aucun effet sur les trois autres policies (
            <code>on_funding</code> est déjà immédiat, <code>manual</code> est pilotée par vous,{" "}
            <code>on_delivery_code</code> a son propre mécanisme indépendant).
          </Callout>

          <h3 className="docs-h3" id="split-releases">Libération partielle (marketplace multi-bénéficiaires)</h3>
          <p>
            <code>POST /transactions/{"{id}"}/release</code> accepte un <code>split_releases</code>{" "}
            optionnel pour libérer seulement une partie des fonds d&apos;un ou plusieurs splits :
          </p>
          <Code lang="json" copyText={exSplitRelease}>{`{ "split_releases": [{ "split": 3, "amount": 3000 }] }`}</Code>
          <p>
            <code>split</code> est l&apos;<code>id</code> numérique du split (celui renvoyé dans{" "}
            <code>transaction.splits[].id</code>, pas l&apos;id du compte), <code>amount</code>{" "}
            doit être inférieur ou égal au reste non encore libéré de ce split. Statut →{" "}
            <code>partially_released</code>, webhook <code>transaction.partially_released</code>.
            Les frais (<code>application_fee</code>/<code>xaalispay_fee</code>) ne sont libérés
            qu&apos;une fois <strong>tous</strong> les splits entièrement libérés, moment où le
            statut passe à <code>released</code>. Omettre <code>split_releases</code> libère tout
            le reste en une fois.
          </p>

          <h2 className="docs-h2" id="statuts">Cycle de vie et statuts d&apos;une transaction</h2>
          <Code lang="text">
            {`                 ┌──────────── transaction.payment_failed ───────────┐
                 │                                                   ▼
pending_payment ─┴─ transaction.funded ─► funded              cancelled
                                            │                     │
                                            │   (nouvel essai réussi du payeur
                                            │    sur le même paiement)
                                            │◄── transaction.funded ┘
                                            ├─► partially_released ─► released
                                            ├─► released
                                            ├─► disputed ─► released | refunded
                                            └─► refunded`}
          </Code>
          <div className="docs-table-wrap">
            <table className="docs-table">
              <thead><tr><th><code>status</code></th><th>Signification</th><th>Actions possibles</th></tr></thead>
              <tbody>
                <tr><td><code>pending_payment</code></td><td>Créée, en attente du paiement de l&apos;acheteur. N&apos;expire pas d&apos;elle-même.</td><td>—</td></tr>
                <tr><td><code>funded</code></td><td>Paiement confirmé, fonds en séquestre.</td><td><code>release</code>, <code>refund</code>, <code>dispute</code>, <code>confirm-delivery</code></td></tr>
                <tr><td><code>partially_released</code></td><td>Une partie des splits a été libérée (multi-bénéficiaires).</td><td><code>release</code>, <code>refund</code> (du reste), <code>dispute</code></td></tr>
                <tr><td><code>released</code></td><td>Tout est libéré vers les bénéficiaires — <strong>final</strong>.</td><td>—</td></tr>
                <tr><td><code>refunded</code></td><td>Remboursée à l&apos;acheteur — <strong>final</strong>.</td><td>—</td></tr>
                <tr><td><code>disputed</code></td><td>Bloquée en litige ; aucune auto-libération.</td><td><code>release</code> ou <code>refund</code> pour trancher</td></tr>
                <tr><td><code>cancelled</code></td><td>Le paiement a échoué (<code>payment_provider_status: &quot;failed&quot;</code>).</td><td>—</td></tr>
              </tbody>
            </table>
          </div>
          <Callout kind="warn" title="cancelled n'est pas un état final">
            Bictorys peut confirmer un succès plus tard sur le même paiement (le payeur a
            réessayé) : la transaction passe alors en <code>funded</code> avec un webhook{" "}
            <code>transaction.funded</code>. N&apos;abandonnez donc pas définitivement la commande
            côté vous sur <code>transaction.payment_failed</code> — proposez plutôt à l&apos;acheteur
            de réessayer, et gardez <code>transaction.funded</code> comme seul signal de paiement
            réussi.
          </Callout>
          <p>
            <code>payment_provider_status</code> donne l&apos;état brut côté opérateur :{" "}
            <code>pending</code>, <code>succeeded</code>, <code>failed</code>, ou{" "}
            <code>amount_mismatch</code> (montant reçu différent de <code>amount</code> — la
            transaction reste <code>pending_payment</code>, contactez XaalisPay).
          </p>
          <p>
            <strong>Récupérer le statut</strong> — les webhooks sont la source principale ; en
            complément (webhook manqué, réconciliation, page de retour),{" "}
            <span className="docs-method docs-method-get">GET</span>
            <code>/transactions/{"{id}"}</code> renvoie l&apos;état courant à tout moment (voir{" "}
            <a href="#exemples">exemples §7</a>).
          </p>

          <h3 className="docs-h3">Suivre l&apos;activité</h3>
          <ul>
            <li><span className="docs-method docs-method-get">GET</span><code>/accounts/{"{id}"}/balance</code> — soldes séquestre / disponible / bloqué / déjà versé.</li>
            <li><span className="docs-method docs-method-get">GET</span><code>/accounts/{"{id}"}/statement</code> — relevé des écritures, filtrable par période, poche, <code>store_id</code>.</li>
            <li><span className="docs-method docs-method-get">GET</span><code>/transactions</code> — vos 200 transactions les plus récentes.</li>
            <li>Avec un accès portail : <code>/connect/portal</code> affiche la même chose sans appel API.</li>
          </ul>
        </section>

        <section className="docs-section" id="authentification">
          <div className="docs-eyebrow">Référence</div>
          <h2 className="docs-h2" id="cles-api">Authentification — clés API</h2>
          <p>
            Deux mécanismes, pour deux usages différents, non exclusifs : une même{" "}
            <code>Platform</code> peut avoir des clés API pour ses serveurs <strong>et</strong>{" "}
            des utilisateurs portail pour ses humains. Les clés API sont l&apos;authentification
            de <strong>votre serveur</strong> vers l&apos;API Connect.
          </p>
          <Code lang="header" copyText="Authorization: Bearer sk_live_ab12cd34EXAMPLE...">
            Authorization: Bearer sk_live_ab12cd34EXAMPLE...
          </Code>
          <ul>
            <li>Préfixe <code>sk_live_</code> en production, <code>sk_test_</code> en mode test — fait partie de la clé, ne le retirez pas.</li>
            <li>La clé n&apos;est montrée <strong>qu&apos;une fois</strong>, à sa création. XaalisPay ne stocke que son hash — en cas de perte, il faut en régénérer une.</li>
            <li>Requête sans clé valide → <code>401</code>. Une clé révoquée est traitée comme invalide, même <code>401</code>.</li>
          </ul>
          <h3 className="docs-h3" id="scopes">Permissions d&apos;une clé (scopes)</h3>
          <p>
            Une clé <strong>sans scope</strong> a accès à toute l&apos;API de votre plateforme. Pour
            limiter une clé (ex. un service qui ne fait que lire), choisissez ses scopes à la
            création ; une requête hors permissions répond <code>403</code>.
          </p>
          <div className="docs-table-wrap">
            <table className="docs-table">
              <thead><tr><th>Scope</th><th>Autorise</th></tr></thead>
              <tbody>
                <tr><td><code>read</code></td><td>Toutes les lectures (<code>GET</code>).</td></tr>
                <tr><td><code>accounts:write</code></td><td>Créer / modifier des comptes connectés.</td></tr>
                <tr><td><code>transactions:write</code></td><td>Créer des transactions, simuler un paiement (test), renvoyer le code de livraison.</td></tr>
                <tr><td><code>funds:write</code></td><td>Libérer, rembourser, contester, confirmer une livraison, retirer (payouts).</td></tr>
                <tr><td><code>webhooks:write</code></td><td>Créer des endpoints webhook.</td></tr>
              </tbody>
            </table>
          </div>

          <h3 className="docs-h3">Rotation</h3>
          <ul>
            <li><strong>Sans portail</strong> : contactez XaalisPay pour générer une nouvelle clé et révoquer l&apos;ancienne.</li>
            <li><strong>Avec portail</strong> : <span className="docs-method docs-method-post">POST</span><code>/connect/portal/api-keys</code> <code>{"{label, mode, scopes}"}</code> (création, secret montré une fois) et <span className="docs-method docs-method-post">POST</span><code>/connect/portal/api-keys/{"{id}"}/revoke</code> — la révocation est immédiate et irréversible.</li>
          </ul>

          <h2 className="docs-h2" id="portail">Portail self-serve</h2>
          <p>
            Le portail (<code>/connect/portal</code>) est un accès web pour un humain de votre
            équipe : consulter transactions et soldes, gérer clés API et endpoints webhook. Pour
            obtenir un accès, voir <a href="#onboarding">Onboarding</a>. Un compte créé par
            XaalisPay reçoit un mot de passe temporaire, à changer à la première connexion.
          </p>
          <p>
            Un token portail est un JWT distinct des clés API : il ne donne accès qu&apos;à
            l&apos;API de <strong>votre</strong> plateforme. Utilisation programmatique possible
            (mêmes endpoints <code>/api/v1/connect/*</code>), mais pour une intégration
            serveur-à-serveur durable, préférez une clé API — le token portail expire (30 min)
            et suppose un flux de refresh, une clé API non.
          </p>

          <h3 className="docs-h3" id="equipe">Équipe, rôles et sécurité</h3>
          <ul>
            <li>
              <strong>Rôles</strong> — <em>Propriétaire</em> : tout, y compris gérer les
              propriétaires ; <em>Administrateur</em> : tout sauf les propriétaires ;{" "}
              <em>Développeur</em> : clés API, webhooks et données, sans mouvements de fonds
              (libération, remboursement, litige, retrait) ni équipe ; <em>Lecture seule</em>.
              Une action hors rôle répond <code>403</code>. Les clés API ne sont pas concernées
              (voir <a href="#scopes">scopes</a>).
            </li>
            <li>
              <strong>Invitations</strong> — un propriétaire ou administrateur crée un lien
              d&apos;invitation à usage unique (valable 7 jours) et le transmet lui-même à la
              personne invitée.
            </li>
            <li>
              <strong>Double authentification</strong> — chaque membre peut l&apos;activer
              (application TOTP : Google Authenticator, Authy…) ; 8 codes de secours sont
              fournis à l&apos;activation. Elle est alors demandée à chaque connexion.
            </li>
            <li>
              <strong>Journal d&apos;activité</strong> — clés, webhooks, équipe, sécurité :
              consultable par les propriétaires et administrateurs.
            </li>
          </ul>

          <h3 className="docs-h3">Endpoints portail (<code>/api/v1/connect/portal/…</code>)</h3>
          <div className="docs-table-wrap">
            <table className="docs-table">
              <thead><tr><th>Endpoint</th><th>Description</th></tr></thead>
              <tbody>
                <tr><td><span className="docs-method docs-method-post">POST</span><code>auth/login</code></td><td><code>{"{email, password}"}</code> → <code>{"{access, refresh, user}"}</code>.</td></tr>
                <tr><td><span className="docs-method docs-method-post">POST</span><code>auth/refresh</code></td><td><code>{"{refresh}"}</code> → <code>{"{access}"}</code> (rotation du refresh activée).</td></tr>
                <tr><td><span className="docs-method docs-method-post">POST</span><code>auth/logout</code></td><td><code>{"{refresh}"}</code> → invalide ce refresh token.</td></tr>
                <tr><td><span className="docs-method docs-method-get">GET</span><code>me</code></td><td>Profil de l&apos;utilisateur portail connecté + sa plateforme.</td></tr>
                <tr><td><span className="docs-method docs-method-post">POST</span><code>change-password</code></td><td><code>{"{new_password}"}</code> (10 caractères minimum).</td></tr>
                <tr><td><span className="docs-method docs-method-get">GET</span>/<span className="docs-method docs-method-post">POST</span><code>api-keys</code></td><td>Liste / création de clés API (secret montré une fois).</td></tr>
                <tr><td><span className="docs-method docs-method-post">POST</span><code>api-keys/{"{id}"}/revoke</code></td><td>Révoque une clé.</td></tr>
                <tr><td><span className="docs-method docs-method-get">GET</span>/<span className="docs-method docs-method-patch">PATCH</span><code>webhook-endpoints/{"{id}"}</code></td><td>Détail / édition (URL, activé, événements souscrits).</td></tr>
                <tr><td><span className="docs-method docs-method-get">GET</span><code>webhook-endpoints/{"{id}"}/deliveries</code></td><td>200 dernières tentatives de livraison.</td></tr>
                <tr><td><span className="docs-method docs-method-post">POST</span><code>webhook-endpoints/{"{id}"}/deliveries/{"{delivery_id}"}/resend</code></td><td>Renvoie une livraison (même <code>id</code> d&apos;événement : votre idempotence s&apos;applique).</td></tr>
                <tr><td><span className="docs-method docs-method-post">POST</span><code>webhook-endpoints/{"{id}"}/test</code></td><td>Envoie un événement <code>webhook.test</code> signé, quels que soient les événements souscrits.</td></tr>
                <tr><td><span className="docs-method docs-method-post">POST</span><code>auth/login/mfa</code></td><td><code>{"{mfa_token, code}"}</code> — 2e étape si <code>auth/login</code> a répondu <code>{"{mfa_required: true, mfa_token}"}</code>.</td></tr>
              </tbody>
            </table>
          </div>
          <p>La création/liste des endpoints webhook se fait sur l&apos;endpoint partagé <code>POST/GET /api/v1/connect/webhook-endpoints</code> (clé API ou token portail).</p>

          <Callout kind="warn" title="Anti-bruteforce">
            5 mots de passe erronés verrouillent le compte avec un backoff exponentiel (1 min,
            puis 2, 4, 8… jusqu&apos;à 60 min max) — <code>429</code> pendant le verrouillage,{" "}
            <code>400</code> pour un mauvais mot de passe hors verrouillage.
          </Callout>
        </section>

        <section className="docs-section" id="webhooks">
          <div className="docs-eyebrow">Référence</div>
          <h2 className="docs-h2">Webhooks</h2>
          <p>
            XaalisPay Connect notifie votre plateforme des changements d&apos;état par webhook
            sortant, signé — plutôt que de faire du polling sur <code>GET /transactions</code>.
          </p>

          <h3 className="docs-h3">Configurer un endpoint</h3>
          <Code lang="http">
            POST /api/v1/connect/webhook-endpoints
            {"\n"}{"{"} &quot;url&quot;: &quot;https://api.votre-plateforme.com/webhooks/xaalispay&quot;, &quot;events&quot;: [] {"}"}
          </Code>
          <p>
            <code>events</code> vide = souscrit à <strong>tous</strong> les événements. Donnez
            une liste (ex. <code>[&quot;transaction.released&quot;, &quot;transaction.refunded&quot;]</code>) pour filtrer.
            La réponse contient <code>secret</code> (préfixe <code>whsec_...</code>) — montré{" "}
            <strong>une seule fois</strong>, gardez-le.
          </p>

          <h3 className="docs-h3">Format de la requête reçue</h3>
          <Code lang="http">
            {`POST <votre url>
Content-Type: application/json
X-XaalisPay-Signature: t=1735300000,v1=5257a869e7...
X-XaalisPay-Event: transaction.released

{"id":"<event_id>","type":"transaction.released","data":{...}}`}
          </Code>
          <p><code>data</code> a la même forme pour tous les événements <code>transaction.*</code> :</p>
          <Code lang="json">
            {`{
  "transaction_id": "d1f9b3a0-...",
  "external_ref": "order-42",
  "status": "released",
  "amount": 10000,
  "currency": "XOF",
  "application_fee": 1000,
  "xaalispay_fee": 200,
  "metadata": { "...": "..." }
}`}
          </Code>
          <p>Et pour les événements <code>payout.*</code> :</p>
          <Code lang="json">
            {`{
  "payout_id": "b2e7...",
  "account_id": "a91c...",
  "account_external_ref": "merchant-1",
  "amount": 9800,
  "status": "succeeded"
}`}
          </Code>

          <h2 className="docs-h2" id="signature">Vérifier la signature</h2>
          <p>
            <code>v1</code> est un HMAC-SHA256, clé = votre <code>secret</code> d&apos;endpoint,
            message = <code>&quot;{"{timestamp}"}.{"{corps brut}"}&quot;</code>. Ne
            re-sérialisez jamais le JSON avant de vérifier — un JSON re-sérialisé n&apos;a
            aucune raison de produire les mêmes octets, la signature ne matchera plus.
          </p>
          <Code lang="python" copyText={sigPy}>{sigPy}</Code>
          <Code lang="node.js" copyText={sigJs}>{sigJs}</Code>
          <Callout kind="warn">
            Dans les deux cas, lisez le corps <strong>brut</strong> (avant tout parsing JSON) —
            en Express par exemple, montez <code>express.raw({"{ type: \"application/json\" }"})</code>{" "}
            sur cette route plutôt que le <code>express.json()</code> global.
          </Callout>

          <h2 className="docs-h2" id="evenements">Catalogue des événements</h2>
          <div className="docs-table-wrap">
            <table className="docs-table">
              <thead><tr><th>Événement</th><th>Déclenché quand</th></tr></thead>
              <tbody>
                <tr><td><code>transaction.funded</code></td><td>Le paiement est confirmé côté Bictorys et les fonds entrent en séquestre.</td></tr>
                <tr><td><code>transaction.payment_failed</code></td><td>Le paiement a échoué ou a été abandonné côté opérateur (solde insuffisant, refus, OTP invalide…) — statut <code>cancelled</code>. <strong>Pas définitif</strong> : si le payeur réessaie et réussit, vous recevrez ensuite <code>transaction.funded</code> (voir <a href="#statuts">cycle de vie</a>).</td></tr>
                <tr><td><code>transaction.released</code></td><td>Libération totale (manuelle, <code>on_funding</code> immédiat, délai <code>after_delay</code> écoulé, ou code de livraison confirmé).</td></tr>
                <tr><td><code>transaction.partially_released</code></td><td>Libération partielle (marketplace multi-splits, tranches).</td></tr>
                <tr><td><code>transaction.refunded</code></td><td>Remboursement à l&apos;acheteur (via <code>/refund</code>, ou automatique si <code>on_delivery_code</code> jamais confirmé).</td></tr>
                <tr><td><code>transaction.disputed</code></td><td>La transaction est bloquée en litige (<code>/dispute</code>).</td></tr>
                <tr><td><code>payout.succeeded</code></td><td>Un retrait vers l&apos;opérateur mobile money a réussi.</td></tr>
                <tr><td><code>payout.failed</code></td><td>Un retrait a échoué (solde recrédité automatiquement).</td></tr>
                <tr><td><code>topup.succeeded</code> / <code>topup.failed</code></td><td>Recharge de trésorerie créditée (montant net) ou échouée.</td></tr>
                <tr><td><code>account.credited</code></td><td>Un compte connecté a été crédité depuis la trésorerie (<code>amount</code>, <code>reason</code>, <code>external_ref</code>).</td></tr>
                <tr><td><code>webhook.test</code></td><td>Événement de test envoyé depuis le portail (aucun effet ; à acquitter en 2xx).</td></tr>
              </tbody>
            </table>
          </div>

          <h3 className="docs-h3">Retry</h3>
          <p>
            Un échec (statut hors 2xx, timeout, erreur réseau) déclenche un retry avec ce
            backoff exact : <strong>15 s, 30 s, 1 min, 2 min, 5 min</strong>, soit 6 tentatives
            au total. Après la 6ᵉ tentative infructueuse, la livraison passe en{" "}
            <code>failed</code> et n&apos;est plus retentée.
          </p>
          <p>
            Votre endpoint doit répondre <strong>2xx rapidement</strong> (timeout de 15 s côté
            XaalisPay) : traitez l&apos;événement de façon asynchrone si besoin, répondez{" "}
            <code>200</code> tout de suite. Chaque livraison porte un <code>id</code>{" "}
            d&apos;événement stable à travers ses tentatives — utilisez-le pour dédupliquer.
          </p>
          <p>
            Historique de livraison via le portail :{" "}
            <code>GET /api/v1/connect/portal/webhook-endpoints/{"{id}"}/deliveries</code>{" "}
            (statut, tentatives, dernière erreur) — pas d&apos;équivalent côté clé API
            aujourd&apos;hui.
          </p>
        </section>

        <section className="docs-section" id="code-livraison">
          <div className="docs-eyebrow">Référence</div>
          <h2 className="docs-h2">Validation de livraison par code</h2>
          <p>
            <code>release_policy=on_delivery_code</code> délègue à XaalisPay la confirmation de
            livraison d&apos;un produit physique, quand vous n&apos;avez pas vous-même de signal
            de livraison fiable. Si vous en avez un, préférez <code>release_policy=manual</code>{" "}
            et appelez <code>/release</code> vous-même.
          </p>

          <ol className="docs-steps">
            <li>
              <span className="docs-step-num">1</span>
              <div className="docs-step-body">
                <span className="docs-step-title">Transaction créée</span>
                <p><code>create_transaction(release_policy=on_delivery_code)</code>.</p>
              </div>
            </li>
            <li>
              <span className="docs-step-num">2</span>
              <div className="docs-step-body">
                <span className="docs-step-title">Financement</span>
                <p>Webhook Bictorys → <code>transaction.funded</code>.</p>
              </div>
            </li>
            <li>
              <span className="docs-step-num">3</span>
              <div className="docs-step-body">
                <span className="docs-step-title">Code envoyé</span>
                <p>Code à 4 chiffres généré, envoyé par SMS à l&apos;acheteur (<code>txn.payer.phone</code>) — le statut reste <code>FUNDED</code>, pas libéré.</p>
              </div>
            </li>
          </ol>

          <div className="docs-branch">
            <div className="docs-branch-card docs-branch-ok">
              <div className="docs-branch-label">Code soumis</div>
              <p><code>POST /transactions/{"{id}"}/confirm-delivery {"{\"code\": \"1234\"}"}</code> → libération <strong>immédiate</strong> → <code>transaction.released</code>.</p>
            </div>
            <div className="docs-branch-card docs-branch-timeout">
              <div className="docs-branch-label">Jamais confirmé (72h)</div>
              <p>Remboursement automatique → <code>transaction.refunded</code>.</p>
            </div>
          </div>

          <p>
            Le code est aussi renvoyé dans <code>EscrowTransactionSerializer.delivery_code</code>{" "}
            — vous pouvez l&apos;afficher vous-même à l&apos;acheteur en plus du SMS, ou le faire
            saisir par votre vendeur. Ce code ne change plus jamais une fois émis : aucun moyen
            de le régénérer, ni côté API ni côté acheteur.
          </p>

          <Callout kind="warn" title="Anti-bruteforce sur le code">
            5 tentatives de code erroné verrouillent la transaction avec le même backoff
            exponentiel que le login. Pendant le verrouillage, même le bon code est refusé —{" "}
            <code>POST /confirm-delivery</code> renvoie <code>400</code> avec un message
            générique dans les deux cas.
          </Callout>

          <Callout kind="info" title="Échéance">
            Par défaut, une transaction <code>on_delivery_code</code> jamais confirmée est
            remboursée automatiquement <strong>72 heures</strong> après le financement
            (réglable côté XaalisPay, <code>CONNECT_DELIVERY_CONFIRMATION_HOURS</code>). Aucune
            action de votre part n&apos;est nécessaire — vous recevrez{" "}
            <code>transaction.refunded</code>.
          </Callout>
        </section>

        <section className="docs-section" id="litige">
          <div className="docs-eyebrow">Référence</div>
          <h2 className="docs-h2">Litige (<code>dispute</code>)</h2>
          <p>
            <code>POST /transactions/{"{id}"}/dispute</code> bloque les fonds en cas de
            contestation (fraude suspectée, litige acheteur/bénéficiaire…) : tout le reste non
            libéré (splits + <code>application_fee</code> + <code>xaalispay_fee</code>) passe de
            la poche <code>escrow</code> à la poche <code>blocked</code>, statut →{" "}
            <code>disputed</code>. Possible uniquement depuis <code>funded</code> ou{" "}
            <code>partially_released</code> (400 sinon). Webhook <code>transaction.disputed</code>.
          </p>
          <Code lang="bash" copyText={exDispute}>{exDispute}</Code>
          <p>Résolution ensuite via les <strong>mêmes</strong> endpoints que le flux normal :</p>
          <ul>
            <li><code>POST /transactions/{"{id}"}/release</code> — tranche en faveur du/des bénéficiaire(s), déplace <code>blocked → available</code>.</li>
            <li><code>POST /transactions/{"{id}"}/refund</code> — tranche en faveur de l&apos;acheteur, sort les fonds du séquestre.</li>
          </ul>
          <Callout kind="warn">
            Une transaction contestée n&apos;est <strong>jamais</strong> libérée automatiquement
            par le filet <code>after_delay</code> — le litige gèle toute auto-libération tant que
            vous n&apos;avez pas tranché explicitement.
          </Callout>
        </section>

        <section className="docs-section" id="erreurs">
          <div className="docs-eyebrow">Référence</div>
          <h2 className="docs-h2">Erreurs et limites de débit</h2>

          <h3 className="docs-h3">Forme des erreurs</h3>
          <p>Trois formes possibles, selon la couche qui répond — vérifiez les trois côté client :</p>
          <Code lang="fallback client">error ?? detail ?? Object.values(body)[0]?.[0]</Code>
          <ul>
            <li>Vues Connect maison (règles métier) : <code>{"{\"error\": \"message en français\"}"}</code>.</li>
            <li>Authentification/permission (DRF natif) : <code>{"{\"detail\": \"message\"}"}</code>.</li>
            <li>Validation de serializer : format DRF standard <code>{"{\"champ\": [\"message\"]}"}</code>.</li>
          </ul>

          <h3 className="docs-h3">Référence par code HTTP</h3>
          <div className="docs-table-wrap">
            <table className="docs-table">
              <thead><tr><th>Code</th><th>Cas</th></tr></thead>
              <tbody>
                <tr><td><strong>400</strong></td><td>Requête invalide côté vous : violation d&apos;invariant de montant, état ne permettant pas l&apos;action, opérateur non activé pour le pays, <code>hold_window_minutes</code> manquant pour <code>after_delay</code>, code de livraison erroné <strong>ou verrouillé après trop de tentatives</strong> (même message générique dans les deux cas), mot de passe portail trop court.</td></tr>
                <tr><td><strong>401</strong></td><td>Aucune credential valide — clé API absente/invalide/révoquée, ou token portail absent/expiré.</td></tr>
                <tr><td><strong>403</strong></td><td>Authentification réussie mais n&apos;autorise pas cette action — ex. une clé API appelant un endpoint portail-only.</td></tr>
                <tr><td><strong>404</strong></td><td>Ressource introuvable <strong>ou appartenant à une autre plateforme</strong> — jamais de fuite d&apos;existence inter-plateforme.</td></tr>
                <tr><td><strong>409</strong></td><td>Conflit d&apos;idempotence : <code>external_ref</code> déjà utilisé pour cette plateforme.</td></tr>
                <tr><td><strong>429</strong></td><td>Limite de débit dépassée, ou compte <strong>portail</strong> verrouillé après trop d&apos;échecs de mot de passe (<strong>pas</strong> le code de livraison, qui renvoie 400).</td></tr>
                <tr><td><strong>502</strong></td><td>Requête acceptée mais l&apos;appel sortant vers Bictorys a échoué — un retry a du sens.</td></tr>
              </tbody>
            </table>
          </div>

          <h3 className="docs-h3">Idempotence</h3>
          <ul>
            <li><strong>Création de compte/transaction</strong> : <code>external_ref</code> unique par plateforme. Un doublon renvoie <code>409</code>, jamais une deuxième ressource créée en silence.</li>
            <li><strong>En-tête <code>X-Idempotency-Key</code></strong> sur création de transaction : un rejeu de la même clé dans les 5 minutes renvoie la réponse mise en cache de la première requête plutôt que d&apos;exécuter à nouveau.</li>
          </ul>

          <h3 className="docs-h3">Limites de débit</h3>
          <div className="docs-table-wrap">
            <table className="docs-table">
              <thead><tr><th>Scope</th><th>Limite</th><th>Clé de comptage</th></tr></thead>
              <tbody>
                <tr><td>API Connect (hors portail)</td><td>600 req/min</td><td>par <code>Platform</code> (pas par IP)</td></tr>
                <tr><td>Auth portail (<code>login</code>)</td><td>40 req/min</td><td>par IP</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            Une réponse <code>429</code> de limite de débit (par opposition au verrouillage
            anti-bruteforce, qui renvoie aussi 429 mais avec un message différent) suit le
            format DRF standard : <code>{"{\"detail\": \"Request was throttled. Expected available in N seconds.\"}"}</code>
          </p>
        </section>

        <section className="docs-section" id="exemples">
          <div className="docs-eyebrow">Pratique</div>
          <h2 className="docs-h2">Exemples de bout en bout</h2>
          <p>
            Tous les exemples ci-dessous ont été rejoués contre un environnement de test
            XaalisPay Connect réel (pas inventés) — remplacez <code>$XAALISPAY_API</code> par
            l&apos;URL de votre environnement et <code>$SK</code> par votre clé API test.
          </p>
          <Code lang="bash">
            {`export XAALISPAY_API="https://api.xaalispay.com"
export SK="sk_test_..."`}
          </Code>

          <h3 className="docs-h3">1. Créer un compte connecté</h3>
          <Code lang="bash" copyText={exAccount}>{exAccount}</Code>
          <Code lang="json — réponse">
            {`{
  "id": "317b47db-c715-4d1d-bad5-39bffe5cbbff",
  "kind": "merchant",
  "external_ref": "merchant-1",
  "display_name": "Boutique Adba",
  "parent": null,
  "payout_method": "",
  "payout_phone": "",
  "status": "active",
  "metadata": {},
  "created_at": "2026-08-24T22:42:58.900976Z"
}`}
          </Code>
          <p><code>external_ref</code> est unique par plateforme — réutilisez-le directement (<code>&quot;beneficiary&quot;: &quot;merchant-1&quot;</code>), pas besoin de retenir l&apos;UUID.</p>

          <h3 className="docs-h3">2. Mettre à jour un compte connecté</h3>
          <Code lang="bash" copyText={exAccountPatch}>{exAccountPatch}</Code>
          <p>
            Réponse : <code>ConnectedAccountSerializer</code> complet, avec les champs modifiés.
            Seuls <code>display_name</code>, <code>payout_method</code>, <code>payout_phone</code>,{" "}
            <code>status</code> et <code>metadata</code> sont acceptés — les autres champs
            envoyés sont ignorés silencieusement.
          </p>

          <h3 className="docs-h3">3. Créer une transaction (sans initier de paiement)</h3>
          <p>Utile pour un flux où <strong>vous</strong> gérez l&apos;encaissement et ne voulez que le séquestre/split (<code>initiate_charge: false</code>, défaut <code>true</code>) :</p>
          <Code lang="bash" copyText={exTxnNoCharge}>{exTxnNoCharge}</Code>
          <Code lang="json — réponse">
            {`{
  "id": "1e6b3789-bff0-4404-bc22-73f746a12628",
  "external_ref": "order-42",
  "amount": 10000,
  "currency": "XOF",
  "country": "SN",
  "status": "pending_payment",
  "release_policy": "manual",
  "application_fee": 1000,
  "xaalispay_fee": 150,
  "payer": { "name": "Awa", "phone": "+221770000000" },
  "splits": [
    {
      "id": 3,
      "beneficiary_account": "317b47db-c715-4d1d-bad5-39bffe5cbbff",
      "beneficiary_external_ref": "merchant-1",
      "amount": 8850,
      "released_amount": 0,
      "status": "pending"
    }
  ],
  "funded_at": null,
  "released_at": null,
  "refunded_at": null,
  "created_at": "2026-08-24T22:43:07.834695Z"
}`}
          </Code>
          <p>Notez <code>xaalispay_fee: 150</code> calculé automatiquement (1,5&nbsp;% de 10 000) et <code>splits[0].amount: 8850</code> = le reste.</p>

          <h3 className="docs-h3">4. Créer une transaction multi-bénéficiaires (<code>splits</code>)</h3>
          <p>Cas marketplace : plusieurs bénéficiaires sur une même transaction, chacun avec son propre montant.</p>
          <Code lang="bash" copyText={exTxnSplits}>{exTxnSplits}</Code>
          <p>
            Réponse : même forme que l&apos;exemple 3, mais <code>splits</code> contient deux
            entrées. <code>splits</code> et <code>beneficiary</code> sont mutuellement exclusifs ;
            la somme <code>xaalispay_fee + application_fee + Σ splits.amount</code> doit égaler{" "}
            <code>amount</code> exactement, sinon 400.
          </p>

          <h3 className="docs-h3">5. Lister les opérateurs mobile money valides pour un pays</h3>
          <Code lang="bash" copyText={exOperators}>{exOperators}</Code>
          <Code lang="json — réponse">{`{ "operators": ["wave", "maxit"], "otp_required": [] }`}</Code>
          <p>Un pays inconnu ou sans opérateur activé renvoie une liste vide, jamais une erreur : <code>{"{\"operators\": [], \"otp_required\": []}"}</code>. Envoyer un <code>payment_method</code> hors liste est rejeté en 400.</p>
          <p>Pays couverts : <code>SN</code>, <code>CI</code>, <code>ML</code>, <code>BJ</code>, <code>TG</code>, <code>BF</code>. <code>otp_required</code> liste les opérateurs qui exigent le champ <code>otp</code> à la création dans ce pays — aujourd&apos;hui Orange Money en Côte d&apos;Ivoire et au Burkina Faso :</p>
          <Code lang="json — GET /operators?country=BF">{`{ "operators": ["moov", "wave", "orange"], "otp_required": ["orange"] }`}</Code>

          <h3 className="docs-h3">6. Créer une transaction avec paiement (checkout Bictorys)</h3>
          <Code lang="bash" copyText={exTxnCharge}>{exTxnCharge}</Code>
          <Code lang="json — réponse">
            {`{
  "id": "caa2fc15-22b3-4e08-b42b-f37c09173158",
  "external_ref": "order-43",
  "status": "pending_payment",
  "payment_provider": "bictorys",
  "payment_provider_status": "pending",
  "checkout_url": "https://pay.bictorys.com/checkout/9653db5a-...",
  "...": "mêmes champs que l'exemple 2"
}`}
          </Code>
          <p>Avec <code>release_policy=on_funding</code>, la transaction passe directement <code>pending_payment → funded → released</code> et vous recevez <code>transaction.funded</code> puis <code>transaction.released</code> en webhook — pas besoin de poller.</p>
          <p>Ici <code>payer.phone</code> est burkinabè (<code>+226</code>) : la transaction est créée avec <code>&quot;country&quot;: &quot;BF&quot;</code> et le paiement part en Wave Burkina, quel que soit le <code>country</code> éventuellement envoyé. <code>payment_method</code> est validé contre les opérateurs de ce pays (400 sinon, <strong>avant</strong> toute création : vous pouvez réessayer avec le même <code>external_ref</code>).</p>

          <h3 className="docs-h3">6 bis. Orange Money avec OTP (Côte d&apos;Ivoire, Burkina Faso)</h3>
          <p>Pour les opérateurs listés dans <code>otp_required</code>, l&apos;acheteur compose <strong>#144*82#</strong> sur son téléphone Orange, reçoit un code, et vous le transmettez dans <code>otp</code>. Affichez ce champ dans votre checkout dès que l&apos;acheteur choisit Orange dans ces pays.</p>
          <Code lang="bash" copyText={exTxnOrangeOtp}>{exTxnOrangeOtp}</Code>
          <p>Sans <code>otp</code> : 400 <code>{"{\"error\": \"Orange Money (CI) exige `otp` : …\"}"}</code>, sans qu&apos;aucune transaction ne soit créée.</p>

          <h3 className="docs-h3">7. Consulter une transaction libérée</h3>
          <Code lang="bash">
            {`curl $XAALISPAY_API/api/v1/connect/transactions/caa2fc15-22b3-4e08-b42b-f37c09173158 \\
  -H "Authorization: Bearer $SK"`}
          </Code>
          <Code lang="json — réponse">
            {`{
  "id": "caa2fc15-22b3-4e08-b42b-f37c09173158",
  "status": "released",
  "payment_provider_status": "succeeded",
  "splits": [
    { "amount": 8850, "released_amount": 8850, "status": "released", "...": "" }
  ],
  "funded_at": "2026-08-24T22:43:53.800154Z",
  "released_at": "2026-08-24T22:43:53.839537Z"
}`}
          </Code>

          <h3 className="docs-h3">8. Consulter le solde et le relevé d&apos;un compte</h3>
          <Code lang="bash">
            {`curl $XAALISPAY_API/api/v1/connect/accounts/317b47db-.../balance \\
  -H "Authorization: Bearer $SK"`}
          </Code>
          <Code lang="json — réponse">
            {`{ "escrow_balance": 0, "available_balance": 8850, "blocked_balance": 0, "paid_out_balance": 0, "updated_at": "2026-09-05T11:29:52.816148Z" }`}
          </Code>
          <Code lang="bash">
            {`curl "$XAALISPAY_API/api/v1/connect/accounts/317b47db-.../statement" \\
  -H "Authorization: Bearer $SK"`}
          </Code>
          <p>Renvoie les écritures comptables (append-only), plus récentes d&apos;abord — filtrable avec <code>?pocket=available</code>, <code>?from=</code>, <code>?to=</code>, <code>?store_id=</code>.</p>

          <h3 className="docs-h3">9. Enregistrer un endpoint webhook</h3>
          <Code lang="bash" copyText={exWebhookRegister}>{exWebhookRegister}</Code>
          <Code lang="json — réponse">
            {`{
  "id": "620d63d2-1922-4b5b-ad9b-9edd6108ccfa",
  "url": "https://api.votre-plateforme.com/webhooks/xaalispay",
  "enabled": true,
  "events": [],
  "created_at": "2026-08-24T22:44:38.971851Z",
  "secret": "whsec_H81I9n21TI-sdU46OSmw5JdeoSMp5gyFVAAalWX6V2U"
}`}
          </Code>
          <p><code>secret</code> n&apos;est renvoyé qu&apos;ici, à la création — copiez-le.</p>

          <h3 className="docs-h3">10. Effectuer un retrait (payout)</h3>
          <p><code>amount</code> est débité en entier du solde <code>available</code>, mais seul <code>net_amount</code> est réellement envoyé à l&apos;opérateur mobile money :</p>
          <Code lang="bash" copyText={exPayout}>{exPayout}</Code>
          <Code lang="json — réponse">
            {`{
  "id": "104f2d5d-ebae-43ad-b9c2-72357568d186",
  "account": "b5013175-dcfa-4e9b-bb29-c29f4e6f4ce4",
  "amount": 8850,
  "net_amount": 8540,
  "xaalispay_fee": 310,
  "method": "wave",
  "phone": "+221770000000",
  "country": "SN",
  "status": "succeeded",
  "provider_id": "px-doc-1",
  "failure_reason": "",
  "created_at": "2026-09-05T11:30:32.382304Z"
}`}
          </Code>
          <p>
            Le statut peut aussi revenir <code>processing</code> (résolution différée, vous
            recevrez <code>payout.succeeded</code> ou <code>payout.failed</code> en webhook) —{" "}
            <code>xaalispay_fee</code>/<code>net_amount</code> sont déjà calculés dès la
            création. Un payout qui échoue est intégralement recrédité sur{" "}
            <code>available</code> — <strong>aucun frais n&apos;est prélevé</strong> :
          </p>
          <Code lang="json — GET /payouts">
            {`[
  { "id": "104f2d5d-...", "status": "succeeded", "amount": 8850, "net_amount": 8540, "xaalispay_fee": 310, "...": "" },
  {
    "id": "69473afe-b5f7-4d82-9e73-65ea7d21d7e2",
    "status": "failed",
    "amount": 8850,
    "net_amount": 8540,
    "xaalispay_fee": 310,
    "failure_reason": "{\\"status\\":400,\\"title\\":\\"BAD_REQUEST\\",\\"details\\":\\"E400-38: Insufficient balance\\",\\"source\\":\\"pay\\"}",
    "...": ""
  }
]`}
          </Code>

          <h3 className="docs-h3">11. Libérer partiellement une transaction (<code>split_releases</code>)</h3>
          <Code lang="bash" copyText={exSplitRelease}>{exSplitRelease}</Code>
          <p>
            Réponse : <code>status: &quot;partially_released&quot;</code>, le{" "}
            <code>released_amount</code> du split ciblé est mis à jour, les autres restent
            intacts. <code>split</code> est l&apos;<code>id</code> numérique du split, pas l&apos;id
            du compte bénéficiaire.
          </p>

          <h3 className="docs-h3">12. Contester une transaction (litige)</h3>
          <Code lang="bash" copyText={exDispute}>{exDispute}</Code>
          <p>
            Réponse : <code>status: &quot;disputed&quot;</code>. Les fonds non encore libérés
            passent de la poche <code>escrow</code> à la poche <code>blocked</code> ; la
            résolution se fait ensuite via <code>/release</code> ou <code>/refund</code>.
          </p>

          <h3 className="docs-h3">13. Consulter le statut public de retour</h3>
          <Code lang="bash" copyText={exReturn}>{exReturn}</Code>
          <Code lang="json — réponse">
            {`{ "status": "released", "success_url": "https://votre-plateforme.com/commande/43?ok=1", "error_url": "" }`}
          </Code>
          <p>Sans authentification — c&apos;est le navigateur de l&apos;acheteur qui appelle cet endpoint après son passage par Bictorys.</p>

          <h3 className="docs-h3">14. Erreurs — formes réelles</h3>
          <Code lang="bash">
            {`# external_ref déjà utilisé sur cette plateforme
curl -X POST $XAALISPAY_API/api/v1/connect/accounts -H "Authorization: Bearer $SK" \\
  -H "Content-Type: application/json" -d '{"external_ref":"merchant-1","display_name":"Doublon","kind":"merchant"}'
# → 409 {"error":"external_ref déjà utilisé : merchant-1"}

# opérateur non activé pour ce pays (SN n'a pas mtn)
curl -X POST $XAALISPAY_API/api/v1/connect/transactions -H "Authorization: Bearer $SK" \\
  -H "Content-Type: application/json" \\
  -d '{"amount":5000,"beneficiary":"merchant-1","release_policy":"manual","payment_method":"mtn","initiate_charge":true}'
# → 400 {"error":"Opérateur 'mtn' non disponible pour le pays 'SN'."}

# Orange Money Côte d'Ivoire / Burkina Faso sans otp
curl -X POST $XAALISPAY_API/api/v1/connect/transactions -H "Authorization: Bearer $SK" \\
  -H "Content-Type: application/json" \\
  -d '{"amount":5000,"beneficiary":"merchant-1","release_policy":"manual","payer":{"phone":"+22670123456"},"payment_method":"orange","initiate_charge":true}'
# → 400 {"error":"Orange Money (BF) exige \`otp\` : l'acheteur compose #144*82# puis transmet le code reçu."}

# aucune authentification
curl $XAALISPAY_API/api/v1/connect/accounts
# → 401 {"detail":"Informations d'authentification non fournies."}

# clé API valide sur un endpoint portail-only
curl $XAALISPAY_API/api/v1/connect/portal/me -H "Authorization: Bearer $SK"
# → 403 {"detail":"Vous n'avez pas la permission d'effectuer cette action."}

# remboursement d'une transaction pas encore financée
curl -X POST $XAALISPAY_API/api/v1/connect/transactions/{id}/refund -H "Authorization: Bearer $SK"
# → 400 {"error":"Transaction non remboursable dans l'état pending_payment."}

# release_policy=after_delay sans hold_window_minutes résolu
curl -X POST $XAALISPAY_API/api/v1/connect/transactions -H "Authorization: Bearer $SK" \\
  -H "Content-Type: application/json" \\
  -d '{"amount":5000,"beneficiary":"merchant-1","release_policy":"after_delay","initiate_charge":false}'
# → 400 {"error":"hold_window_minutes (fourni ou Platform.default_hold_window_minutes) doit être strictement positif pour release_policy=after_delay."}`}
          </Code>
        </section>

        <footer className="docs-footer">
          Rédigé et vérifié contre le code et les tests réels d&apos;<code>apps/connect/</code>,
          dernière mise à jour le 2026-09-27 (implémentation de <code>release_policy=after_delay</code>{" "}
          et <code>hold_window_minutes</code>, documentation du litige, du <code>PATCH</code>{" "}
          compte, des types de compte connecté, des transactions multi-bénéficiaires, de la
          libération partielle et de l&apos;API publique de retour, et ajout d&apos;une FAQ sur
          l&apos;usage en paiement simple). Si un exemple ne correspond plus au comportement de
          l&apos;API, il doit être rejoué contre un environnement de test avant d&apos;être
          corrigé.
        </footer>
      </main>
    </div>
  );
}
