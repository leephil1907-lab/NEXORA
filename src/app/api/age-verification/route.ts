import { NextResponse } from "next/server";
import { createAgeCookieToken, AGE_COOKIE_NAME, ageCookieOptions, hasValidAgeCookie } from "@/lib/server/age-cookie";
import { clientIp, rateLimit, tooManyResponse } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const verified = hasValidAgeCookie(request);
    return NextResponse.json({ verified }, {
      headers: { "Cache-Control": "no-store, private" },
    });
  } catch {
    return NextResponse.json({ verified: false, error: "Age confirmation is not configured." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const ipLimit = rateLimit("age:ip", clientIp(request), 10, 60_000);
  if (!ipLimit.ok) return tooManyResponse(ipLimit.retryAfterSeconds, "age confirmation attempts");

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return NextResponse.json({ error: "Cross-origin age confirmation is not accepted." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
  }

  const body = await request.json().catch(() => null) as {
    confirm?: unknown;
    over18?: unknown;
    respect?: unknown;
  } | null;

  if (!body || body.confirm !== true || body.over18 !== true || body.respect !== true) {
    const response = NextResponse.json({
      verified: false,
      error: "Confirm that you are at least 18 and agree to follow the NEXORA content rules.",
    }, { status: 400 });
    response.cookies.set(AGE_COOKIE_NAME, "", { ...ageCookieOptions(new URL(request.url).protocol === "https:"), maxAge: 0 });
    return response;
  }

  try {
    const response = NextResponse.json({ verified: true, expiresIn: 60 * 60 * 24 * 365 }, {
      headers: { "Cache-Control": "no-store, private" },
    });
    response.cookies.set(
      AGE_COOKIE_NAME,
      createAgeCookieToken(),
      ageCookieOptions(new URL(request.url).protocol === "https:")
    );
    return response;
  } catch {
    return NextResponse.json({ verified: false, error: "Secure age confirmation is not configured on this deployment." }, { status: 503 });
  }
}
