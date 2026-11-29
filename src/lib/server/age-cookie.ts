import { createHmac, timingSafeEqual } from "node:crypto";

export const AGE_COOKIE_NAME = "nexora_age_confirmed";
export const AGE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function secret(): string {
  const value = process.env.NEXORA_AGE_COOKIE_SECRET;
  if (!value || value.length < 32) {
    throw new Error("NEXORA_AGE_COOKIE_SECRET must be configured with at least 32 characters.");
  }
  return value;
}

function signature(expiresAt: number): string {
  return createHmac("sha256", secret()).update(`nexora-age-v1:${expiresAt}`).digest("hex");
}

export function createAgeCookieToken(now = Date.now()): string {
  const expiresAt = Math.floor(now / 1000) + AGE_COOKIE_MAX_AGE;
  return `${expiresAt}.${signature(expiresAt)}`;
}

export function hasValidAgeCookie(request: Request, now = Date.now()): boolean {
  try {
    const cookieHeader = request.headers.get("cookie") || "";
    const cookie = cookieHeader.split(";").map((part) => part.trim())
      .find((part) => part.startsWith(`${AGE_COOKIE_NAME}=`));
    if (!cookie) return false;
    const token = decodeURIComponent(cookie.slice(AGE_COOKIE_NAME.length + 1));
    const [expiryRaw, supplied] = token.split(".");
    if (!/^\d{10}$/.test(expiryRaw || "") || !/^[a-f0-9]{64}$/.test(supplied || "")) return false;
    const expiresAt = Number(expiryRaw);
    const nowSeconds = Math.floor(now / 1000);
    if (!Number.isSafeInteger(expiresAt) || expiresAt <= nowSeconds || expiresAt > nowSeconds + AGE_COOKIE_MAX_AGE + 60) return false;
    const expected = Buffer.from(signature(expiresAt), "hex");
    const actual = Buffer.from(supplied, "hex");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function ageCookieOptions(secure: boolean) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
    maxAge: AGE_COOKIE_MAX_AGE,
  };
}
