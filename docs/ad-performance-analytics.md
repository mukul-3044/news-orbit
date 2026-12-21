# NewsBloom BD: advertisement performance analytics

## Deployment order

1. Keep the existing four ad migrations and existing data. Apply the new
   `supabase/migrations/20261222000100_ad_performance_analytics.sql` in the same
   Supabase project, before deploying the app. The migration introduces a new
   table, index and two narrowly authorized functions; it does not modify existing
   campaign or story records.
2. Ensure either `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY` is set only
   on the server in both Codespaces and Vercel. Do not use a
   `NEXT_PUBLIC_` prefix. `NEXT_PUBLIC_SUPABASE_URL` must point to the same project.
   Without a server secret, banners can display, but tracking is unavailable.
3. Run `node --test tests/ad-event-ticket.test.mjs` (Node 24+) and `npm run build`.
4. Start the development server and use an active test campaign on the homepage.
   Take note of the current report. View at least half of the loaded banner image
   for at least one continuous second in the visible tab. Click its actual link.
   Refresh the Advertisement Performance report in the Admin dashboard. Use a
   freshly rendered page if testing a new counted instance; repeat clicks on the
   same signed ticket are deliberately deduplicated.

## Metrics and limits

- A viewable impression is a loaded banner image at least 50% in the viewport
  for one continuous second while the document is visible.
- A click is a click or middle-button activation of the banner's existing
  HTTPS destination. Navigation does not depend on telemetry.
- Every signed server-rendered banner ticket is valid for up to six hours
  (or until campaign expiry) and permits at most one impression and one click.
  Cached or revisited client pages may reuse a ticket.
- CTR = clicks / viewable impressions x 100. A quick click can occur before an
  impression qualifies, so CTR may exceed 100%; it is undefined (shown as a dash)
  when impressions are zero.
- Date windows are rolling 7, 30 or 90 days. The summary includes all campaigns;
  the table displays up to 200 campaigns ranked by impressions and clicks.
- No historical event data is invented. This is best-effort operational
  measurement, not independently audited, fraud-proof or billing-grade tracking.
  Bots that obtain new tickets can still inflate metrics; privacy controls or
  network failures can suppress events.
- The event table stores campaign ID, placement, random event ID, event type and
  timestamp, not visitor IP, identifiers, cookies or user agent. The app does not
  automatically delete events; monitor database storage and establish a retention
  policy before significant traffic.

## Read-only live verification

From the Supabase SQL Editor, the following verifies the two event counts without
revealing visitor data:

```sql
select campaign_id, event_type, count(*) as event_count
from public.nb_ad_events
group by campaign_id, event_type
order by campaign_id, event_type;
```

The server-only recording function grants execute to service_role only; the admin
report checks the authenticated user's actual profile role. Direct table access is
not granted to anonymous or authenticated users. The new API never accepts an
arbitrary redirect URL and never exposes the Supabase service secret.
