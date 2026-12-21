import SiteLogo from "@/app/SiteLogo";
import { publicPageMetadata } from "@/lib/site-metadata";
import Link from "next/link";
import { LocalText, LanguageSwitch } from "../Bilingual";

export const metadata = publicPageMetadata("/about", "আমাদের সম্পর্কে | About Us", "NEWSBLOOM BD-এর লক্ষ্য, সংবাদ প্রকাশনা ও দায়িত্বশীল সাংবাদিকতা সম্পর্কে জানুন।");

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
        <h1><LocalText bn={"আমাদের সম্পর্কে"} en={"About Us"} /></h1>
        <p><LocalText bn={"NEWSBLOOM BD একটি অনলাইন সংবাদমাধ্যম।"} en={"NEWSBLOOM BD is an online news publication."} /></p>
        <p><LocalText bn={"জাতীয়, আন্তর্জাতিক, রাজনীতি, কৃষি, অর্থনীতি, খেলাধুলা, শিক্ষা, বিজ্ঞান ও প্রযুক্তির সংবাদ প্রকাশ করা আমাদের লক্ষ্য।"} en={"Our aim is to cover national and international affairs, politics, agriculture, economy, sports, education, science and technology."} /></p>
        <p><LocalText bn={"আমাদের লক্ষ্য নির্ভুল, দায়িত্বশীল ও তথ্যনির্ভর সাংবাদিকতা।"} en={"Our mission is accurate, responsible and evidence-based journalism."} /></p>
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
