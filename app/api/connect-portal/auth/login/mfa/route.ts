// /home/user/xaalispay/app/api/connect-portal/auth/login/mfa/route.ts
import { proxySessionOpening } from "../../../_session";

/** Deuxième étape de connexion (code de double authentification). */
export async function POST(request: Request) {
  return proxySessionOpening(request, "/api/v1/connect/portal/auth/login/mfa");
}
