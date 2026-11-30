import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "nexora_age_confirmed";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

async function validAgeCookie(token: string | undefined): Promise<boolean> {
  const secret = process.env.NEXORA_AGE_COOKIE_SECRET;
  if (!token || !secret || secret.length < 32) return false;
  const [expiryRaw, signatureHex] = token.split(".");
  if (!/^\d{10}$/.test(expiryRaw || "") || !/^[a-f0-9]{64}$/.test(signatureHex || "")) return false;
  const expiresAt = Number(expiryRaw);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now || expiresAt > now + MAX_AGE_SECONDS + 60) return false;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const signature = new Uint8Array(signatureHex.match(/.{2}/g)!.map((byte) => Number.parseInt(byte, 16)));
    const payload = new TextEncoder().encode(`nexora-age-v1:${expiresAt}`);
    return await crypto.subtle.verify("HMAC", key, signature, payload);
  } catch {
    return false;
  }
}

/** Static files (template previews, icons) must never be redirected: the age
 * gate would also break the Next image optimizer's internal fetch of them. */
const STATIC_ASSET = /\.(?:avif|css|gif|ico|jpe?g|js|json|map|png|svg|txt|webp|woff2?)$/i;

export async function middleware(request: NextRequest) {
  if (STATIC_ASSET.test(request.nextUrl.pathname)) return NextResponse.next();

  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (await validAgeCookie(token)) return NextResponse.next();

  const destination = new URL("/", request.url);
  destination.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(destination);
}

export const config = {
  matcher: [
    "/sign-in/:path*",
    "/studio/:path*",
    "/tools/:path*",
    "/templates/:path*",
    "/workflows/:path*",
    "/jobs/:path*",
    "/tasks/:path*",
    "/profile/:path*",
    "/account/:path*",
    "/credits/:path*",
    "/pricing/:path*",
    "/api-access/:path*",
    "/chat/:path*",
    "/characters/:path*",
    "/cases/:path*",
  ],
};
