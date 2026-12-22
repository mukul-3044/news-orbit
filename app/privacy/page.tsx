import Link from "next/link";
import SiteLogo from "@/app/SiteLogo";
import { LocalText, LanguageSwitch } from "../Bilingual";
import { publicPageMetadata } from "@/lib/site-metadata";

export const metadata = publicPageMetadata("/privacy", "গোপনীয়তা নীতি | Privacy Policy",
  "NEWSBLOOM BD-এর সংবাদ পাঠ, ওয়েব বিশ্লেষণ, বিজ্ঞাপন ও তথ্য ব্যবহারের বিবরণ।");

const sections = [
  { bnTitle: "পাঠক ও ওয়েবসাইট ব্যবহার", enTitle: "Readers and website use",
    bn: "সংবাদ পড়তে অ্যাকাউন্ট তৈরি করতে হয় না। ভাষা নির্বাচন মনে রাখতে ব্রাউজারের local storage এবং একই tab session-এ একই সংবাদ পুনরায় গণনা কমাতে session storage ব্যবহার করা হয়। হোস্টিং ও ডেটাবেজ সেবার নিজস্ব প্রযুক্তিগত লগ থাকতে পারে।",
    en: "Readers do not need an account to read news. Browser local storage remembers language preferences, and session storage helps avoid repeatedly counting the same article in a tab session. Hosting and database providers may keep their own operational logs." },
  { bnTitle: "সংবাদ ও বিজ্ঞাপন পরিমাপ", enTitle: "News and advertisement measurement",
    bn: "নিজস্ব analytics-এ প্রকাশিত সংবাদের view ও referral category এবং বিজ্ঞাপনের campaign, placement, impression, click, random event identifier ও সময় গণনা করা হয়। নিজস্ব বিজ্ঞাপন event table-এ পাঠকের IP address, account identity, cookie বা user agent সংরক্ষণ করা হয় না। অস্থায়ী article-view receipt-এ random event identifier ও মেয়াদ থাকে। অপব্যবহার কমাতে IP থেকে server-secret দিয়ে তৈরি প্রতি ঘণ্টায় পরিবর্তিত ছদ্মনামযুক্ত rate-limit key ও মিনিটভিত্তিক request count রাখা হয়; আলাদা rate-limit table-এ সরাসরি IP রাখা হয় না। পুরোনো counter পরবর্তী traffic-এর সময় ধাপে ধাপে মুছে ফেলা হয়।",
    en: "First-party measurement records published article views and referral categories, and advertisement campaign, placement, impressions, clicks, random event identifiers and times. Our ad-event table does not store reader IP addresses, account identity, cookies or user agents. Temporary article-view receipts contain random event identifiers and expiry times. To reduce abuse, a separate rate-limit table stores an hourly rotating, secret-keyed pseudonymous IP-derived identifier and minute-level request count, not the raw IP. Old counters are cleared opportunistically during later traffic." },
  { bnTitle: "তৃতীয় পক্ষের সেবা", enTitle: "Third-party services",
    bn: "Vercel ও Supabase হোস্টিং ও ডেটাবেজের কাজ করে। Google Analytics চালু থাকলে ওয়েবসাইট ব্যবহার পরিমাপের জন্য Google-এর সেবা ব্যবহৃত হয়; এটি নিজস্ব cookies বা identifiers ব্যবহার করতে পারে। বাইরে হোস্ট করা ছবি এবং বিজ্ঞাপনের গন্তব্যের নিজস্ব গোপনীয়তা নীতি থাকতে পারে।",
    en: "Vercel and Supabase provide hosting and database services. When enabled, Google Analytics measures site usage and may use its own cookies or identifiers. Externally hosted images and advertiser destinations may have their own privacy practices." },
  { bnTitle: "সংবাদকর্মীর অ্যাকাউন্ট", enTitle: "Newsroom accounts",
    bn: "অনুমোদিত সংবাদকর্মীদের পরিচয়, ইমেইল, ভূমিকা ও লগইন তথ্য Supabase Auth এবং profile system-এর মাধ্যমে পরিচালিত হয়। সম্পাদকীয় কার্যক্রমের audit log সংরক্ষিত হতে পারে। অনুবাদ সুবিধা ব্যবহার করলে সংশ্লিষ্ট লেখা MyMemory translation service-এ পাঠানো হয়। গোপন বা অপ্রকাশযোগ্য লেখা অনুবাদ সেবায় পাঠাবেন না।",
    en: "Authorized newsroom accounts use Supabase Auth and profiles to manage identity, email, role and login. Editorial activity may be logged. Using the translation feature sends the selected text to the MyMemory translation service. Confidential or unpublished sensitive information should not be sent to that service." },
  { bnTitle: "ডেটা ও আপনার পছন্দ", enTitle: "Data and your choices",
    bn: "নিজস্ব analytics ও account data সাইট পরিচালনার প্রয়োজন অনুযায়ী রাখা হয়। ব্রাউজারের privacy settings ও storage controls দিয়ে স্থানীয় তথ্য মুছতে বা বিভিন্ন tracking সীমিত করতে পারেন। তথ্য সংশোধন বা গোপনীয়তার প্রশ্নের জন্য আমাদের যোগাযোগ পেজ ব্যবহার করুন।",
    en: "First-party measurement and account data are kept according to operational needs. Browser privacy settings and storage controls can clear local data or restrict some tracking. Use our contact page for correction requests or privacy questions." },
];

export default function PrivacyPage() {
  return <main className="nb-info-page">
    <div className="nb-info-header">
      <Link href="/"><SiteLogo /></Link><LanguageSwitch />
    </div>
    <Link href="/"><LocalText bn="← প্রচ্ছদ" en="← Home" /></Link>
    <section className="nb-info-content">
      <h1><LocalText bn="গোপনীয়তা নীতি" en="Privacy Policy" /></h1>
      {sections.map(section => <div className="nb-privacy-section" key={section.enTitle}>
        <h2><LocalText bn={section.bnTitle} en={section.enTitle} /></h2>
        <p><LocalText bn={section.bn} en={section.en} /></p>
      </div>)}
      <Link href="/contact"><LocalText bn="যোগাযোগ করুন" en="Contact us" /></Link>
    </section>
    <footer className="nb-info-footer">
      <Link href="/about"><LocalText bn="আমাদের সম্পর্কে" en="About Us" /></Link>
      <Link href="/contact"><LocalText bn="যোগাযোগ" en="Contact" /></Link>
      <Link href="/editorial-policy"><LocalText bn="সম্পাদকীয় নীতিমালা" en="Editorial Policy" /></Link>
    </footer>
  </main>;
}
