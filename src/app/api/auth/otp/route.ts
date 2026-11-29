import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasValidAgeCookie } from "@/lib/server/age-cookie";
import { clientIp, rateLimit, tooManyResponse } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!hasValidAgeCookie(request)) {
    return NextResponse.json({ code: "AGE_VERIFICATION_REQUIRED", error: "Confirm that you are 18 or older before creating an account or signing in." }, { status: 403 });
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return NextResponse.json({ error: "Cross-origin authentication requests are not accepted." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
  }

  const ipLimit = rateLimit("auth:otp", clientIp(request), 8, 60_000);
  if (!ipLimit.ok) return tooManyResponse(ipLimit.retryAfterSeconds, "sign-in requests");

  const body = await request.json().catch(() => null) as { email?: unknown; next?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const next = typeof body?.next === "string" && body.next.startsWith("/") && !body.next.startsWith("//")
    ? body.next : "/studio";
  const requestOrigin = new URL(request.url).origin;
  const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  const redirectOrigin = configuredOrigin && new URL(configuredOrigin).origin === configuredOrigin
    ? configuredOrigin : requestOrigin;

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${redirectOrigin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ sent: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Authentication service is unavailable." }, { status: 503 });
  }
}
