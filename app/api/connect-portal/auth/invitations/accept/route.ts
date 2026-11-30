// /home/user/xaalispay/app/api/connect-portal/auth/invitations/accept/route.ts
import { proxySessionOpening } from "../../../_session";

/** Acceptation d'une invitation d'équipe : crée le membre et ouvre sa session. */
export async function POST(request: Request) {
  return proxySessionOpening(request, "/api/v1/connect/portal/auth/invitations/accept");
}
