# NEWSBLOOM BD
**See Beyond the Headlines**

বাংলা ও ইংরেজি অনলাইন সংবাদমাধ্যম এবং editorial CMS। Next.js App Router, React, TypeScript, Supabase ও Vercel ব্যবহার করে তৈরি।

## প্রধান সুবিধা
- Responsive homepage, বিভাগভিত্তিক সংবাদ, archive ও search
- বাংলা/ইংরেজি article URLs, social metadata ও news sitemap
- Admin, Editor, Journalist roles, editorial workflow, byline ও audit logs
- Article views, referral ও newsroom analytics
- বিজ্ঞাপন campaign, desktop/mobile banner, sponsored content ও ad measurement

## লোকালি চালানো
Node.js 24 ব্যবহার করুন। বিদ্যমান Supabase project-এর configuration অনুযায়ী `.env.example` থেকে `.env.local` তৈরি করুন। প্রকৃত secret কখনো Git-এ commit করবেন না।

```bash
npm ci
npm run dev
```

Browser-এ http://localhost:3000 খুলুন।

```bash
node --test tests/*.test.mjs
npm run build
npm audit --omit=dev
```

## Supabase
বিদ্যমান production Supabase project-এ নতুন migration নির্দিষ্ট ক্রমে apply করুন। পুরোনো migration বা schema.sql দিয়ে চলমান database পুনরায় তৈরি করবেন না। `supabase/schema.sql` প্রাথমিক historical schema; সম্পূর্ণ বর্তমান CMS-এর baseline নয়। Live schema backup, data backup ও storage backup আলাদা নিরাপদ স্থানে রাখুন।

বর্তমান RPC এবং schema-তে পুরোনো internal SQL function নাম থাকতে পারে। সেগুলো ইচ্ছাকৃতভাবে রাখা হয়েছে যাতে পূর্ববর্তী migrations ও RLS না ভাঙে।

## Vercel deployment
বিদ্যমান GitHub repository ও Vercel project-কে অক্ষত রেখে production branch deploy করুন। Preview build ও live production একই Supabase project ব্যবহার করলে test data চিহ্নিত করে রাখুন। Environment variables সঠিক project-এর সঙ্গে মিলিয়ে নিন।

Public contact email প্রকাশের আগে `NEXT_PUBLIC_CONTACT_EMAIL` সেট করুন। Google Analytics প্রয়োজন না হলে `NEXT_PUBLIC_GA_MEASUREMENT_ID=disabled` সেট করুন। Privacy text ও tracking preferences প্রকাশের আগে মালিক যাচাই করবেন।

## Release checks
- Database migration, Supabase RLS এবং role tests
- Production build, automated tests, admin ও bilingual article smoke tests
- Advertisement, view এবং referral measurement
- Vercel Firewall rate limits, reporting, backup and restore readiness
- Public domain, SSL, Google Search Console, sitemap এবং performance
- Approved contact information ও privacy policy

বিস্তারিত: `docs/ad-performance-analytics.md` এবং `docs/seo-performance-finalization.md`।
