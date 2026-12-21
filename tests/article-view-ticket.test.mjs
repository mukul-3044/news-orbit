import assert from "node:assert/strict";
import { test } from "node:test";
import { issueViewTicket, verifyViewTicket } from "../lib/article-view-ticket.ts";
import { issueAdEventTicket } from "../lib/ad-event-ticket.ts";
import { readBoundedJson } from "../lib/bounded-json.ts";

test("article view tickets are signed, expiring, unique and scoped to article views", () => {
  const previous = process.env.SUPABASE_SECRET_KEY;
  const previousRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const now = Date.now;
  try {
    delete process.env.SUPABASE_SECRET_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    assert.equal(issueViewTicket("example-slug"), null);
    process.env.SUPABASE_SECRET_KEY = "local-test-secret";
    const slug = "বাংলা-সংবাদ";
    const token = issueViewTicket(slug);
    assert.ok(token);
    const receipt = verifyViewTicket(token);
    assert.equal(receipt.slug, slug);
    assert.notEqual(issueViewTicket(slug), token);
    const [body, sig] = token.split(".");
    assert.equal(verifyViewTicket(body + "." + (sig[0] === "A" ? "B" : "A") + sig.slice(1)), null);
    assert.equal(verifyViewTicket(issueAdEventTicket("9170a9c4-c65e-4952-971b-f5cd5334d4fc","homepage_top",null)), null);
    Date.now = () => receipt.exp + 1;
    assert.equal(verifyViewTicket(token), null);
  } finally {
    Date.now = now;
    if (previous === undefined) delete process.env.SUPABASE_SECRET_KEY;
    else process.env.SUPABASE_SECRET_KEY = previous;
    if (previousRole === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = previousRole;
  }
});

test("bounded JSON rejects actual oversized or malformed body", async () => {
  const request = body => new Request("http://localhost/api/article-view", { method: "POST", body });
  assert.deepEqual(await readBoundedJson(request('{"source":"direct"}'), 100), { source: "direct" });
  await assert.rejects(readBoundedJson(request("x".repeat(101)), 100), /Body too large/);
  await assert.rejects(readBoundedJson(request("{bad"), 100), SyntaxError);
});
