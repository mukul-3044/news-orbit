"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { getAuthClient } from "./auth-client";
import { clearAuthFlow, verifyAuthFlow } from "./session-guard";

export default function PasswordForm({
  mode,
}: {
  mode: "setup" | "reset";
}) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      try {
        const supabase = getAuthClient();

        if (!supabase) {
          throw new Error("Configuration unavailable");
        }

        const { data, error } =
          await supabase.auth.getUser();

        if (!active) return;

        if (error || !data.user) {
          setMessage(
            "লিংকটি অকার্যকর অথবা মেয়াদ শেষ হয়েছে। নতুন লিংক সংগ্রহ করুন।"
          );
          return;
        }

        const { data: sessionData, error: sessionError } =
          await supabase.auth.getSession();

        if (!active) return;

        if (
          sessionError ||
          !sessionData.session ||
          sessionData.session.user.id !== data.user.id ||
          !verifyAuthFlow(
            data.user.id,
            sessionData.session.access_token,
            mode
          )
        ) {
          setMessage(
            "অনুমোদিত লিংক ছাড়া পাসওয়ার্ড সেট করা যাবে না।"
          );
          return;
        }

        setReady(true);
      } catch {
        if (active) {
          setMessage("অ্যাকাউন্ট যাচাই করা যায়নি।");
        }
      } finally {
        if (active) setChecking(false);
      }
    }

    void verifySession();

    return () => {
      active = false;
    };
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!ready || busy || completed) return;

    setMessage("");

    if (password.length < 12) {
      setMessage(
        "পাসওয়ার্ড কমপক্ষে ১২ অক্ষরের হতে হবে।"
      );
      return;
    }

    if (
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password)
    ) {
      setMessage(
        "পাসওয়ার্ডে অন্তত একটি বড় হাতের ইংরেজি অক্ষর, একটি ছোট হাতের ইংরেজি অক্ষর, একটি সংখ্যা এবং একটি বিশেষ চিহ্ন থাকতে হবে।"
      );
      return;
    }

    if (password !== confirm) {
      setMessage("দুটি পাসওয়ার্ড মিলছে না।");
      return;
    }

    const supabase = getAuthClient();
    if (!supabase) return;

    setBusy(true);

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      const session = sessionData.session;

      if (
        sessionError ||
        !session ||
        !verifyAuthFlow(
          session.user.id,
          session.access_token,
          mode
        )
      ) {
        setReady(false);
        setMessage(
          "সেশনের মেয়াদ শেষ হয়েছে। নতুন লিংক সংগ্রহ করুন।"
        );
        return;
      }

      const { data: verified, error: verifyError } =
        await supabase.auth.getUser(session.access_token);

      if (
        verifyError ||
        !verified.user ||
        verified.user.id !== session.user.id
      ) {
        setReady(false);
        setMessage("অ্যাকাউন্ট যাচাই ব্যর্থ হয়েছে।");
        return;
      }

      const { data: latest } =
        await supabase.auth.getSession();

      if (
        !latest.session ||
        latest.session.user.id !== verified.user.id ||
        !verifyAuthFlow(
          verified.user.id,
          latest.session.access_token,
          mode
        )
      ) {
        setReady(false);
        setMessage("সেশন পরিবর্তিত হয়েছে। নতুন লিংক সংগ্রহ করুন।");
        return;
      }

      const { error } =
        await supabase.auth.updateUser({
          password,
        });

      if (error) {
        setMessage(
          "পাসওয়ার্ড পরিবর্তন করা যায়নি। আবার চেষ্টা করুন।"
        );
        return;
      }

      clearAuthFlow();
      setPassword("");
      setConfirm("");
      setCompleted(true);
      setReady(false);

      const { error: signOutError } =
        await supabase.auth.signOut({
          scope: "global",
        });

      setMessage(
        signOutError
          ? "পাসওয়ার্ড সেট হয়েছে। পুনরায় লগইনের আগে বর্তমান সেশন থেকে লগআউট করুন।"
          : "পাসওয়ার্ড সফলভাবে সেট হয়েছে। এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন।"
      );
    } catch {
      setMessage(
        "অনুরোধ সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।"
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

      <h1>
        {mode === "setup"
          ? "অ্যাকাউন্টের পাসওয়ার্ড সেট করুন"
          : "নতুন পাসওয়ার্ড সেট করুন"}
      </h1>

      {checking && <p>অ্যাকাউন্ট যাচাই চলছে...</p>}

      {ready && !completed && (
        <form className="cmsForm" onSubmit={submit}>
          <label>
            নতুন পাসওয়ার্ড
            <input
              type="password"
              autoComplete="new-password"
              aria-describedby="password-policy-help"
              minLength={12}
              required
              disabled={busy}
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
            />
          </label>

          <p id="password-policy-help">
            পাসওয়ার্ড কমপক্ষে ১২ অক্ষরের হতে হবে।
            অন্তত একটি বড় হাতের ইংরেজি অক্ষর (A-Z),
            একটি ছোট হাতের ইংরেজি অক্ষর (a-z),
            একটি সংখ্যা (0-9) এবং একটি বিশেষ চিহ্ন
            (!@#$%) ব্যবহার করুন।
          </p>

          <label>
            পাসওয়ার্ড নিশ্চিত করুন
            <input
              type="password"
              autoComplete="new-password"
              minLength={12}
              required
              disabled={busy}
              value={confirm}
              onChange={(e) =>
                setConfirm(e.target.value)
              }
            />
          </label>

          <button disabled={busy}>
            {busy
              ? "অপেক্ষা করুন..."
              : "পাসওয়ার্ড সংরক্ষণ করুন"}
          </button>
        </form>
      )}

      {message && (
        <p className="cmsMessage" role="status">
          {message}
        </p>
      )}

      <p>
        <a href="/admin">লগইন পেজে ফিরে যান</a>
      </p>

      {!checking && !ready && !completed && (
        <p>
          <a href="/auth/forgot-password">
            নতুন পাসওয়ার্ড রিকভারি লিংক সংগ্রহ করুন
          </a>
        </p>
      )}
    </main>
  );
}
