// /home/user/xaalispay/app/api/connect-portal/_session.ts
import { NextResponse } from "next/server";
import { CONNECT_PORTAL_REFRESH_COOKIE_NAME, REFRESH_COOKIE_MAX_AGE } from "@/lib/auth-cookies";
import { getApiBaseUrl } from "@/lib/site-url";

/** Relaie un POST vers une route Django qui OUVRE une session portail (2e
 * étape 2FA, acceptation d'invitation) : seul le serveur Next voit le refresh
 * token, reposé aussitôt en cookie httpOnly portail. */
export async function proxySessionOpening(request: Request, backendPath: string): Promise<NextResponse> {
  const res = await fetch(`${getApiBaseUrl()}${backendPath}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: await request.text(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return NextResponse.json(data, { status: res.status });

  const response = NextResponse.json({ access: data.access, user: data.user }, { status: res.status });
  response.cookies.set(CONNECT_PORTAL_REFRESH_COOKIE_NAME, data.refresh, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: REFRESH_COOKIE_MAX_AGE,
  });
  return response;
}
