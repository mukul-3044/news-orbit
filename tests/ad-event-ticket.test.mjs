// Run with Node.js 24+: node --test tests/ad-event-ticket.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { issueAdEventTicket, verifyAdEventTicket } from "../lib/ad-event-ticket.ts";

test("ad event tickets are signed, unique, expiring and tamper resistant", () => {
  const previousSecret = process.env.SUPABASE_SECRET_KEY;
  const previousRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const actualNow = Date.now;
  try {
    delete process.env.SUPABASE_SECRET_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    const campaign = "9170a9c4-c65e-4952-971b-f5cd5334d4fc";
    assert.equal(issueAdEventTicket(campaign, "homepage_top", null), null);
    process.env.SUPABASE_SECRET_KEY = "only-a-local-test-secret";
    const token = issueAdEventTicket(campaign, "homepage_top", null);
    assert.ok(token);
    const payload = verifyAdEventTicket(token);
    assert.equal(payload.campaign, campaign);
    assert.equal(payload.placement, "homepage_top");
    assert.notEqual(issueAdEventTicket(campaign, "homepage_top", null), token);
    const [body, sig] = token.split(".");
    assert.equal(verifyAdEventTicket((body[0] === "A" ? "B" : "A") + body.slice(1) + "." + sig), null);
    assert.equal(verifyAdEventTicket(body + "." + (sig[0] === "A" ? "B" : "A") + sig.slice(1)), null);
    assert.equal(issueAdEventTicket(campaign, "homepage_top", new Date(Date.now() - 1000).toISOString()), null);
    Date.now = () => payload.exp + 1;
    assert.equal(verifyAdEventTicket(token), null);
    Date.now = actualNow;
    process.env.SUPABASE_SECRET_KEY = "different-local-test-secret";
    assert.equal(verifyAdEventTicket(token), null);
  } finally {
    Date.now = actualNow;
    if (previousSecret === undefined) delete process.env.SUPABASE_SECRET_KEY;
    else process.env.SUPABASE_SECRET_KEY = previousSecret;
    if (previousRole === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = previousRole;
  }
});
