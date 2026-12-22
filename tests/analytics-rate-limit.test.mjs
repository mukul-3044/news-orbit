import test from "node:test";
import assert from "node:assert/strict";
import { analyticsClientKey, analyticsRateLimited } from "../lib/analytics-rate-limit.ts";

const secret = "test-secret-not-a-real-key";
const date = new Date("2026-12-23T00:15:00Z");
const first = new Headers({"x-vercel-forwarded-for":"192.0.2.1","x-forwarded-for":"192.0.2.2"});

test("rate-limit keys share one hourly budget per canonical IP and are secret-keyed", () => {
  const key = analyticsClientKey(first, secret, true, date);
  assert.match(key, /^[0-9a-f]{64}$/);
  assert.equal(key, analyticsClientKey(new Headers({"x-vercel-forwarded-for":"192.0.2.1"}), secret, true, date));
  assert.notEqual(key, analyticsClientKey(new Headers({"x-vercel-forwarded-for":"192.0.2.2"}), secret, true, date));
  assert.notEqual(key, analyticsClientKey(first, "different-secret", true, date));
  assert.notEqual(key, analyticsClientKey(first, secret, true, new Date("2026-12-23T01:00:00Z")));
  assert.equal(key, analyticsClientKey(first, secret, true, new Date("2026-12-23T00:59:59Z")));
  const ipv6 = ip => analyticsClientKey(new Headers({"x-vercel-forwarded-for":ip}), secret, true, date);
  assert.equal(ipv6("2001:db8:0:0:0:0:0:1"), ipv6("2001:DB8::1"));
});

test("non-Vercel and malformed forwarded IPs use a shared conservative bucket", () => {
  const unknown = analyticsClientKey(new Headers(), secret, true, date);
  assert.equal(analyticsClientKey(first, secret, false, date), unknown);
  assert.equal(analyticsClientKey(new Headers({"x-vercel-forwarded-for":"192.0.2.1, 192.0.2.2"}), secret, true, date), unknown);
  assert.equal(analyticsClientKey(new Headers({"x-vercel-forwarded-for":"fake", "x-forwarded-for":"192.0.2.1"}), secret, true, date), unknown);
  assert.equal(analyticsClientKey(new Headers({"x-forwarded-for":"192.0.2.1"}), secret, true, date), analyticsClientKey(first, secret, true, date));
});

test("rate-limited analytics returns HTTP 429 without caching", async () => {
  const response = analyticsRateLimited();
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("Retry-After"), "60");
  assert.equal(response.headers.get("Cache-Control"), "no-store");
});
