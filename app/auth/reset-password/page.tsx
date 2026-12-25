import Link from "next/link";

export default function ResetPasswordPage() {
  return (
    <main className="wrap section adminPage">
      <div className="eyebrow">
        NEWSBLOOM BD CMS
      </div>

      <h1>পাসওয়ার্ড রিসেট করুন</h1>

      <p>
        পাসওয়ার্ড পরিবর্তন করতে আপনার ইমেইলে
        পাঠানো অনুমোদিত Recovery Link ব্যবহার করুন।
      </p>

      <p>
        <Link href="/auth/forgot-password">
          নতুন রিকভারি লিংক সংগ্রহ করুন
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
