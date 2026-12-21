import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { AdPlacement } from "./ad-types";

const TTL_MS = 6 * 60 * 60 * 1000;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AdEventTicket = {
  campaign: string;
  placement: string;
  id: string;
  exp: number;
};

// Server only. Domain separation keeps these tickets specific to ad measurement.
export function adEventSecret(): string | undefined {
  return process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
}

function sign(body: string, secret: string) {
  return createHmac("sha256", secret).update("newsbloom-ad-event:v1:" + body).digest();
}

export function issueAdEventTicket(campaign: string, placement: AdPlacement, endsAt: string | null): string | null {
  const secret = adEventSecret();
  if (!secret || !uuid.test(campaign)) return null;
  const now = Date.now();
  const exp = Math.min(now + TTL_MS, endsAt ? Date.parse(endsAt) : Number.POSITIVE_INFINITY);
  if (!Number.isSafeInteger(exp) || exp <= now) return null;
  const body = Buffer.from(JSON.stringify({ campaign, placement, id: randomUUID(), exp })).toString("base64url");
  return body + "." + sign(body, secret).toString("base64url");
}

export function verifyAdEventTicket(token: unknown): AdEventTicket | null {
  const secret = adEventSecret();
  if (!secret || typeof token !== "string" || token.length > 768) return null;
  const parts = token.split(".");
  if (parts.length !== 2 || !/^[A-Za-z0-9_-]+$/.test(parts[0]) || !/^[A-Za-z0-9_-]{43}$/.test(parts[1])) return null;
  const [body, signature] = parts;
  const supplied = Buffer.from(signature, "base64url");
  const expected = sign(body, secret);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const ticket = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!ticket || typeof ticket !== "object" ||
        typeof ticket.campaign !== "string" || !uuid.test(ticket.campaign) ||
        typeof ticket.id !== "string" || !uuid.test(ticket.id) ||
        typeof ticket.placement !== "string" ||
        !Number.isSafeInteger(ticket.exp) || ticket.exp <= Date.now()) return null;
    return ticket as AdEventTicket;
  } catch {
    return null;
  }
}
