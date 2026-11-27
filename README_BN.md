# NEWS ORBIT — Free Starter
স্লোগান: SEE BEYOND THE HEADLINES.

## এই প্যাকেজে
- Responsive বাংলা-প্রধান নিউজ হোমপেজ
- জাতীয়, আন্তর্জাতিক, কৃষি, মৎস্য, প্রাণিসম্পদ, ব্যবসা, খেলাধুলা, বিনোদন, আবহাওয়া ও প্রযুক্তি বিভাগ
- নিউজ কার্ড, Breaking News, Weather panel
- Supabase-এর প্রাথমিক database schema
- Demo content (বাস্তব সংবাদ নয়)

## লোকালি চালানো
Node.js 20+ ইনস্টল করে:
```bash
npm install
npm run dev
```
`http://localhost:3000` খুলুন।

## GitHub তৈরি
1. https://github.com/signup এ গিয়ে ফ্রি অ্যাকাউন্ট খুলুন ও ইমেইল verify করুন।
2. New repository → `news-orbit` তৈরি করুন।
3. ZIP extract করে সব ফাইল repository-তে upload করুন।

## Free hosting
1. https://vercel.com/signup এ GitHub দিয়ে sign up করুন।
2. Add New Project থেকে `news-orbit` import করুন এবং Deploy দিন।
3. বিনামূল্যের `*.vercel.app` ঠিকানা পাওয়া যাবে (নাম available থাকা সাপেক্ষে)।

## Full CMS-এর পরবর্তী কাজ
এই starter হলো website foundation, সম্পূর্ণ production CMS নয়। পরবর্তী ধাপে Supabase Auth, admin/editor/journalist login, news submission ও approval workflow, secure role management, image upload, search, sitemap, SEO, audit log, backup ও security testing যুক্ত করতে হবে। Supabase-এ `supabase/schema.sql` চালানোর আগে schema বুঝে নিন। কোনো service-role key public বা GitHub-এ দেবেন না। Free-tier usage limits ও platform policies প্রযোজ্য।

নমুনা সংবাদগুলো যাচাই করা বাস্তব খবর নয়—প্রকাশের আগে নিজস্ব যাচাইকৃত সংবাদ দিয়ে প্রতিস্থাপন করুন।
