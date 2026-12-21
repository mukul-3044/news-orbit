import SiteLogo from "@/app/SiteLogo";
import { publicPageMetadata } from "@/lib/site-metadata";
import Link from "next/link";
import { LocalText, LanguageSwitch } from "../Bilingual";

export const metadata = publicPageMetadata("/editorial-policy", "সম্পাদকীয় নীতিমালা | Editorial Policy", "NEWSBLOOM BD-এর নির্ভুলতা, নিরপেক্ষতা, সংশোধন, অনুবাদ ও বিজ্ঞাপন নীতিমালা।");

export default function Page() {
  return (
    <main className="nb-info-page">
      <div className="nb-info-header">
        <Link href="/">
          <SiteLogo alt="NEWSBLOOM BD" />
        </Link>
        <LanguageSwitch />
      </div>

      <Link href="/">
        <LocalText bn="← প্রচ্ছদ" en="← Home" />
      </Link>

      <section className="nb-info-content">
        <small>NEWSBLOOM BD</small>
        <h1><LocalText bn={"সম্পাদকীয় নীতিমালা"} en={"Editorial Policy"} /></h1>
        <p><LocalText bn={"নির্ভুলতা: সংবাদ প্রকাশের আগে তথ্য ও উৎস যাচাই করা আমাদের নীতিগত লক্ষ্য।"} en={"Accuracy: Our policy is to verify information and sources before publication."} /></p>
        <p><LocalText bn={"নিরপেক্ষতা: সংবাদ ও মতামত পৃথকভাবে উপস্থাপন করা হবে।"} en={"Impartiality: News and opinion should be presented separately."} /></p>
        <p><LocalText bn={"সংশোধন: কোনো ভুল শনাক্ত হলে যথাযথ সংশোধনের ব্যবস্থা করা হবে।"} en={"Corrections: Identified errors should be corrected appropriately."} /></p>
        <p><LocalText bn={"গোপনীয়তা: ব্যক্তিগত তথ্য ও সংবেদনশীল বিষয় প্রকাশে দায়িত্বশীলতা বজায় রাখা হবে।"} en={"Privacy: Personal information and sensitive subjects should be handled responsibly."} /></p>
        <p><LocalText bn={"অনুবাদ: স্বয়ংক্রিয় অনুবাদে ভুল থাকতে পারে। প্রকাশের আগে সম্পাদকীয় যাচাই করা উচিত।"} en={"Translation: Automated translations may contain errors and should receive editorial review before publication."} /></p>
        <p><LocalText bn={"বিজ্ঞাপন: বিজ্ঞাপন ও স্পন্সরকৃত বিষয়বস্তু সংবাদ থেকে পৃথকভাবে চিহ্নিত করা হবে।"} en={"Advertising: Advertisements and sponsored content should be clearly distinguished from news."} /></p>
      </section>

      <footer className="nb-info-footer">
        <Link href="/about"><LocalText bn="আমাদের সম্পর্কে" en="About Us" /></Link>
        <Link href="/contact"><LocalText bn="যোগাযোগ" en="Contact" /></Link>
        <Link href="/editorial-policy"><LocalText bn="সম্পাদকীয় নীতিমালা" en="Editorial Policy" /></Link>
        <Link href="/privacy"><LocalText bn="গোপনীয়তা নীতি" en="Privacy Policy" /></Link>
      </footer>
    </main>
  );
}
