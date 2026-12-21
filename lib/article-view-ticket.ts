import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
function viewSecret() { return process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY; }

const duration = 6 * 60 * 60 * 1000;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type ViewTicket = { slug: string; id: string; exp: number };

function sign(body: string, secret: string) {
  return createHmac("sha256", secret).update("newsbloom-article-view:v1:" + body).digest();
}

export function issueViewTicket(slug: string): string | null {
  const secret = viewSecret();
  if (!secret || !slug.trim() || slug.length > 300) return null;
  const body = Buffer.from(JSON.stringify({ slug, id: randomUUID(), exp: Date.now() + duration })).toString("base64url");
  return body + "." + sign(body, secret).toString("base64url");
}

export function verifyViewTicket(token: unknown): ViewTicket | null {
  const secret = viewSecret();
  if (!secret || typeof token !== "string" || token.length > 2400) return null;
  const parts = token.split(".");
  if (parts.length !== 2 || !/^[A-Za-z0-9_-]+$/.test(parts[0]) || !/^[A-Za-z0-9_-]{43}$/.test(parts[1])) return null;
  const [body, signature] = parts;
  const supplied = Buffer.from(signature, "base64url");
  const expected = sign(body, secret);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const v = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!v || typeof v.slug !== "string" || !v.slug.trim() || v.slug.length > 300 ||
      typeof v.id !== "string" || !uuidPattern.test(v.id) ||
      !Number.isSafeInteger(v.exp) || v.exp <= Date.now()) return null;
    return v as ViewTicket;
  } catch { return null; }
}
