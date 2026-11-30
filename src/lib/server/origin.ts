/**
 * Origin helpers used by mutating API routes (CSRF defence).
 *
 * The request's own forwarded host is the authoritative same-origin signal.
 * NEXT_PUBLIC_APP_URL is accepted as an additional trusted origin because on
 * Render/proxies the Host header can be rewritten, but it must never be the
 * only comparison: a mismatch between that env value and the host actually
 * served (preview URL, custom domain, www vs apex) would otherwise reject
 * legitimate same-site requests.
 */

function forwardedOrigin(request: Request): string | null {
  const host = (request.headers.get("x-forwarded-host") || request.headers.get("host") || "")
    .split(",")[0]
    .trim();
  if (!host) return null;
  const forwardedProto = (request.headers.get("x-forwarded-proto") || "").split(",")[0].trim();
  const protocol = forwardedProto === "http" || forwardedProto === "https"
    ? forwardedProto
    : new URL(request.url).protocol.replace(":", "");
  try {
    return new URL(`${protocol}://${host}`).origin;
  } catch {
    return null;
  }
}

function configuredOrigin(): string | null {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!configured) return null;
  try {
    return new URL(configured).origin;
  } catch {
    return null;
  }
}

export function publicRequestOrigin(request: Request): string {
  return configuredOrigin() ?? forwardedOrigin(request) ?? new URL(request.url).origin;
}

export function isSecureRequest(request: Request): boolean {
  const origin = forwardedOrigin(request) ?? publicRequestOrigin(request);
  return origin.startsWith("https://");
}

export function isSameOriginRequest(request: Request): boolean {
  // Browsers set Sec-Fetch-Site themselves and scripts cannot forge it, so it
  // remains correct even when a proxy rewrites Host/X-Forwarded-Host.
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "same-origin" || fetchSite === "none") return true;
  if (fetchSite === "cross-site") return false;

  const origin = request.headers.get("origin");
  // Same-origin form posts and server-to-server calls may omit Origin.
  if (!origin) return true;

  let candidate: string;
  try {
    candidate = new URL(origin).origin;
  } catch {
    return false;
  }

  // 1. The host this request actually arrived on.
  if (forwardedOrigin(request) === candidate) return true;

  // 2. An explicitly configured canonical origin.
  if (configuredOrigin() === candidate) return true;

  return false;
}
