import { createHmac } from "node:crypto";
import { isIP } from "node:net";

// Trust the platform-provided single IP only on Vercel. No client-provided
// identifier, cookie or arbitrary forwarded chain is used as a rate-limit key.
function canonicalIp(value: string | null): string | null {
  const ip = value?.trim() ?? "";
  if (isIP(ip) === 4) return ip;
  if (isIP(ip) !== 6) return null;
  try { return new URL("http://[" + ip + "]/").hostname.slice(1, -1); }
  catch { return null; }
}

export function analyticsClientKey(
  headers: Headers,
  secret: string,
  onVercel = process.env.VERCEL === "1",
  now = new Date(),
): string {
  const ip = onVercel
    ? canonicalIp(headers.get("x-vercel-forwarded-for") ?? headers.get("x-forwarded-for"))
    : null;
  // Missing/invalid IPs and non-Vercel environments share a conservative
  // fallback bucket rather than trusting a spoofable request header.
  const identity = ip ? "ip:" + ip : "unknown";
  const utcHour = now.toISOString().slice(0, 13);
  return createHmac("sha256", secret)
    .update("newsbloom-analytics-rate-limit:v1:" + utcHour + ":" + identity)
    .digest("hex");
}

export function analyticsRateLimited(): Response {
  return Response.json({ error: "Too many analytics requests" }, {
    status: 429,
    headers: { "Retry-After": "60", "Cache-Control": "no-store" },
  });
}
