# Final branding and remaining launch verification

## Deploy in this order
1. Apply `20261222000200_article_view_replay_protection.sql` to the existing
   Supabase project before deploying application code. It creates a receipt
   table and service-only RPC. Existing article view/referral counters and old
   functions remain unchanged for compatibility during rollout.
2. Configure the verified public contact email with `NEXT_PUBLIC_CONTACT_EMAIL`.
   Do not invent a contact address. Review the privacy page's descriptions,
   establish retention and contact handling, and decide whether additional analytics
   consent mechanisms are needed for your audience. Existing GA is preserved
   unless `NEXT_PUBLIC_GA_MEASUREMENT_ID=disabled` is explicitly configured.
3. Run tests and build. Test the homepage, articles in both languages, one
   article view and its referral, ads, login and Privacy/Contact pages. Confirm
   production deploy uses the intended commit and correct Supabase project.

## Security and measurement notes
An article view now requires a short-lived signed ticket issued only on a
rendered published article page. The database atomically deduplicates the
ticket and increments the existing view and referral counters together.
Receipts expire; expired records are cleaned opportunistically. Requests are
bounded in size and cross-site browser submissions are rejected. Anonymous
users and authenticated clients cannot execute the new recording RPC directly.
Do not expose the service-role or secret key.

This prevents straightforward repeated submissions of the SAME ticket; bots
that obtain new tickets from real page requests can still inflate counts.
For IP-based distributed rate limiting, set Vercel Firewall rules for
POST /api/article-view and POST /api/ad-event before broad public traffic.
Select a threshold suitable for actual readership and shared IP addresses;
review rate-limit events and false positives. The application patch does NOT
claim that an external firewall rule has already been configured.

Basic nosniff, referrer/privacy permissions headers and admin framing
restriction are added. No full CSP is asserted because existing analytics,
images and other integrations need compatibility testing.

## Backup
The existing live schema dump is not a complete data/storage backup.
Keep private backups outside Git, document restore procedures, and do not
publish actual credentials. Production deployment and search indexing remain
separate validation steps.
