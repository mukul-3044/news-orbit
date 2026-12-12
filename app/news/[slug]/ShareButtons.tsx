"use client";

import { useState } from "react";

export default function ShareButtons({
  url,
  title,
}: {
  url: string;
  title: string;
}) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  const facebook =
    "https://www.facebook.com/sharer/sharer.php?u=" +
    encodeURIComponent(url);

  const whatsapp =
    "https://wa.me/?text=" +
    encodeURIComponent(title + "\n" + url);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="nb-share">
      <span className="nb-share-label">
        সংবাদটি শেয়ার করুন
      </span>

      <div className="nb-share-buttons">
        <a
          className="nb-share-facebook"
          href={facebook}
          target="_blank"
          rel="noopener noreferrer"
        >
          Facebook
        </a>

        <a
          className="nb-share-whatsapp"
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
        >
          WhatsApp
        </a>

        <button type="button" onClick={copyLink}>
          {copied ? "✓ কপি হয়েছে" : "Copy Link"}
        </button>

        <button
          type="button"
          onClick={() => window.print()}
        >
          Print
        </button>
      </div>

      {failed && (
        <input
          aria-label="সংবাদের লিংক"
          value={url}
          readOnly
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  );
}
