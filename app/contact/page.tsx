import SiteLogo from "@/app/SiteLogo";
import { publicPageMetadata } from "@/lib/site-metadata";
import Link from "next/link";
import { LocalText, LanguageSwitch } from "../Bilingual";

export const metadata = publicPageMetadata("/contact", "যোগাযোগ | Contact Us", "NEWSBLOOM BD-তে সংবাদ, মতামত, অভিযোগ ও সংশোধনের জন্য যোগাযোগের তথ্য।");

export default function Page() {
  const configuredEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "";
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(configuredEmail) ? configuredEmail : null;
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
        <h1><LocalText bn={"যোগাযোগ"} en={"Contact Us"} /></h1>
        <p><LocalText bn={"সংবাদ, মতামত, অভিযোগ ও তথ্য সংশোধনের জন্য যোগাযোগ করুন।"} en={"Contact us regarding news, feedback, complaints and corrections."} /></p>
        {email ? <p><strong><LocalText bn="অফিসিয়াল ইমেইল: " en="Official email: " /></strong>
          <a href={"mailto:" + email}>{email}</a></p> :
          <p><LocalText bn="অফিসিয়াল যোগাযোগের তথ্য শিগগিরই প্রকাশ করা হবে।" en="Official contact details will be published once available." /></p>}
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
