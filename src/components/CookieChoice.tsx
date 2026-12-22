"use client";

import { setConsent, tracking } from "@/lib/track";

/** On the privacy page: brings the banner back to answer again. */
export function CookieChoice() {
  if (!tracking) return null;
  return (
    <p className="mb-4">
      <button type="button" className="button" onClick={() => setConsent(null)}>
        Mudar minha escolha de cookies
      </button>
    </p>
  );
}
