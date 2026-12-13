import type { Metadata } from "next";
import Link from "next/link";
import { LocalText, LanguageSwitch } from "../Bilingual";

export const metadata: Metadata = {
  title: "যোগাযোগ | Contact Us",
  description: "Contact Us — NEWSBLOOM BD",
  alternates: {
    canonical: "https://www.newsbloombd.com/contact",
  },
};

export default function Page() {
  return (
    <main className="nb-info-page">
      <div className="nb-info-header">
        <Link href="/">
          <img src="/newsbloom-bd-logo.png" alt="NEWSBLOOM BD" />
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
        <p><LocalText bn={"অফিসিয়াল যোগাযোগের তথ্য শিগগিরই প্রকাশ করা হবে।"} en={"Official contact details will be published once available."} /></p>
      </section>

      <footer className="nb-info-footer">
        <Link href="/about"><LocalText bn="আমাদের সম্পর্কে" en="About Us" /></Link>
        <Link href="/contact"><LocalText bn="যোগাযোগ" en="Contact" /></Link>
        <Link href="/editorial-policy"><LocalText bn="সম্পাদকীয় নীতিমালা" en="Editorial Policy" /></Link>
      </footer>
    </main>
  );
}
