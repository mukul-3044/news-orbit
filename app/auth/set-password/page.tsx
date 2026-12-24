import Link from "next/link";

export default function SetPasswordPage() {
  return (
    <main className="wrap section adminPage">
      <div className="eyebrow">
        NEWSBLOOM BD CMS
      </div>

      <h1>অ্যাকাউন্টের পাসওয়ার্ড সেট করুন</h1>

      <p>
        পাসওয়ার্ড সেট করতে আপনার ইমেইলে পাঠানো
        অনুমোদিত Invitation Link ব্যবহার করুন।
      </p>

      <p>
        <Link href="/auth/forgot-password">
          নতুন পাসওয়ার্ড রিকভারি লিংক সংগ্রহ করুন
        </Link>
      </p>

      <p>
        <Link href="/admin">
          লগইন পেজে ফিরে যান
        </Link>
      </p>
    </main>
  );
}
