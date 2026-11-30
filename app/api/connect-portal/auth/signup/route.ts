// /home/user/xaalispay/app/api/connect-portal/auth/signup/route.ts
import { NextResponse } from "next/server";
import { CONNECT_PORTAL_REFRESH_COOKIE_NAME, REFRESH_COOKIE_MAX_AGE } from "@/lib/auth-cookies";
import { getApiBaseUrl } from "@/lib/site-url";

/** Inscription self-service d'une plateforme Connect — même contrat que la
 * route de connexion voisine : le backend crée la plateforme (mode test) et
 * ouvre la session ; seul le serveur Next voit le refresh token, reposé
 * aussitôt en cookie httpOnly portail. */
export async function POST(request: Request) {
  const body = await request.text();
  const apiBaseUrl = getApiBaseUrl();

  const res = await fetch(`${apiBaseUrl}/api/v1/connect/portal/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    return NextResponse.json(data, { status: res.status });
  }

  const response = NextResponse.json({ access: data.access, user: data.user }, { status: 201 });
  response.cookies.set(CONNECT_PORTAL_REFRESH_COOKIE_NAME, data.refresh, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: REFRESH_COOKIE_MAX_AGE,
  });
  return response;
}
