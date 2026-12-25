"use client";

import { useEffect, useRef, useState } from "react";
import { getAuthClient } from "../auth-client";
import { clearAuthFlow, saveAuthFlow } from "../session-guard";
import PasswordForm from "../PasswordForm";

type Mode = "setup" | "reset";

async function verifyLink(): Promise<Mode> {
  clearAuthFlow();

  const url = new URL(window.location.href);
  const hash = new URLSearchParams(url.hash.slice(1));

  const type = hash.get("type");
  const accessToken = hash.get("access_token");
  const refreshToken = hash.get("refresh_token");

  const linkError =
    hash.get("error") ||
    url.searchParams.get("error");

  window.history.replaceState(
    null, "", "/auth/callback"
  );

  if (
    linkError ||
    !accessToken ||
    !refreshToken ||
    (type !== "invite" && type !== "recovery")
  ) {
    throw new Error("Invalid authentication link");
  }

  const supabase = getAuthClient();

  if (!supabase) {
    throw new Error("Configuration unavailable");
  }

  const { data, error } =
    await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });

  if (error || !data.session) {
    throw new Error("Invalid session");
  }

  const { data: verified, error: userError } =
    await supabase.auth.getUser(
      data.session.access_token
    );

  if (
    userError ||
    !verified.user ||
    verified.user.id !== data.session.user.id
  ) {
    throw new Error("User verification failed");
  }

  const mode: Mode =
    type === "invite" ? "setup" : "reset";

  saveAuthFlow(
    verified.user.id,
    data.session.access_token,
    mode
  );

  return mode;
}

export default function AuthCallbackPage() {
  const task = useRef<Promise<Mode> | null>(null);

  const [mode, setMode] = useState<Mode | null>(null);

  const [message, setMessage] = useState(
    "অ্যাকাউন্ট যাচাই চলছে..."
  );

  useEffect(() => {
    let active = true;

    if (!task.current) {
      task.current = verifyLink();
    }

    task.current
      .then((verifiedMode) => {
        if (active) setMode(verifiedMode);
      })
      .catch(() => {
        if (!active) return;

        clearAuthFlow();

        setMessage(
          "লিংকটি অকার্যকর অথবা মেয়াদ শেষ হয়েছে। নতুন লিংক সংগ্রহ করুন।"
        );
      });

    return () => {
      active = false;
    };
  }, []);

  if (mode) {
    return <PasswordForm mode={mode} />;
  }

  return (
    <main className="wrap section adminPage">
      <div className="eyebrow">
        NEWSBLOOM BD CMS
      </div>

      <h1>অ্যাকাউন্ট যাচাইকরণ</h1>

      <p className="cmsMessage" role="status">
        {message}
      </p>

      <p>
        <a href="/auth/forgot-password">
          নতুন রিকভারি লিংক সংগ্রহ করুন
        </a>
      </p>

      <p>
        <a href="/admin">
          লগইন পেজে ফিরে যান
        </a>
      </p>
    </main>
  );
}
