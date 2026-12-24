"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { getAuthClient } from "../auth-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (busy || sent) return;

    const supabase = getAuthClient();

    if (!supabase) {
      setMessage("সার্ভিস বর্তমানে পাওয়া যাচ্ছে না।");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const { error } =
        await supabase.auth.resetPasswordForEmail(
          email.trim().toLowerCase(),
          {
            redirectTo:
              "https://www.newsbloombd.com/auth/callback",
          }
        );

      if (error) {
        setMessage(
          "অনুরোধ সম্পন্ন করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।"
        );
        return;
      }

      setSent(true);

      setMessage(
        "এই ইমেইলে অনুমোদিত অ্যাকাউন্ট থাকলে পাসওয়ার্ড রিকভারি লিংক পাঠানো হবে। Inbox এবং Spam Folder পরীক্ষা করুন।"
      );
    } catch {
      setMessage(
        "অনুরোধ সম্পন্ন করা যায়নি। পরে আবার চেষ্টা করুন।"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="wrap section adminPage">
      <div className="eyebrow">
        NEWSBLOOM BD CMS
      </div>

      <h1>পাসওয়ার্ড ভুলে গেছেন?</h1>

      <p>
        আপনার নিবন্ধিত ইমেইল ঠিকানা ব্যবহার করে
        পাসওয়ার্ড রিকভারি লিংক সংগ্রহ করুন।
      </p>

      {!sent && (
        <form className="cmsForm" onSubmit={submit}>
          <label>
            ইমেইল ঠিকানা
            <input
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              disabled={busy}
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
            />
          </label>

          <button disabled={busy}>
            {busy
              ? "অপেক্ষা করুন..."
              : "রিকভারি লিংক পাঠান"}
          </button>
        </form>
      )}

      {message && (
        <p className="cmsMessage" role="status">
          {message}
        </p>
      )}

      <p>
        <a href="/admin">
          লগইন পেজে ফিরে যান
        </a>
      </p>
    </main>
  );
}
