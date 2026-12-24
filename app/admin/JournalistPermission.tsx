"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase-browser";

type Author = {
  id: string;
  display_name: string;
};

export default function JournalistPermission({
  userId,
  active,
}: {
  userId: string;
  active: boolean;
}) {
  const [authors, setAuthors] = useState<Author[]>([]);
  const [authorId, setAuthorId] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const supabase = getSupabase();
      if (!supabase) return;

      setReady(false);
      setMessage("");

      const [authorResult, permissionResult] =
        await Promise.all([
          supabase
            .from("authors")
            .select("id,display_name")
            .eq("is_active", true)
            .order("display_name"),
          supabase
            .from("journalist_permissions")
            .select("author_id,can_publish")
            .eq("user_id", userId)
            .maybeSingle(),
        ]);

      if (cancelled) return;

      if (authorResult.error || permissionResult.error) {
        setMessage("Unable to load publishing permissions.");
        return;
      }

      setAuthors(authorResult.data || []);
      setAuthorId(permissionResult.data?.author_id || "");
      setEnabled(permissionResult.data?.can_publish === true);
      setReady(true);
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function save() {
    const supabase = getSupabase();

    if (!supabase || !ready || busy) return;

    if (enabled && (!active || !authorId)) {
      setMessage("Select an active account and byline.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const result = enabled
        ? await supabase
            .from("journalist_permissions")
            .upsert({
              user_id: userId,
              author_id: authorId,
              can_publish: true,
            }, { onConflict: "user_id" })
        : await supabase
            .from("journalist_permissions")
            .update({ can_publish: false })
            .eq("user_id", userId);

      if (result.error) throw result.error;

      setMessage("Publishing permission saved.");
    } catch {
      setMessage("Unable to save publishing permission.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{
      display: "grid",
      gap: 8,
      minWidth: 210
    }}>
      <strong>Publishing Permission</strong>

      <select
        aria-label="Assigned byline"
        value={authorId}
        disabled={!ready || busy || !active}
        onChange={e => setAuthorId(e.target.value)}
      >
        <option value="">Select byline</option>

        {authors.map(author => (
          <option key={author.id} value={author.id}>
            {author.display_name}
          </option>
        ))}
      </select>

      <label>
        <input
          type="checkbox"
          checked={enabled}
          disabled={!ready || busy || (!active && !enabled)}
          onChange={e => setEnabled(e.target.checked)}
        />
        {" "}Direct Publishing
      </label>

      <button
        type="button"
        className="secondaryBtn"
        disabled={!ready || busy}
        onClick={save}
      >
        {busy ? "Saving..." : "Save Permission"}
      </button>

      {message && (
        <small role="status">{message}</small>
      )}
    </div>
  );
}
