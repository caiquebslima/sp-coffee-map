"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { getConsent, setConsent, subscribeConsent, tracking } from "@/lib/track";

/** Asks once, at first visit. Refusing is as easy as accepting. */
export function CookieBanner() {
  // The server can't know the answer, so it renders nothing ("yes" hides the banner).
  const consent = useSyncExternalStore(subscribeConsent, getConsent, () => "yes" as const);
  if (!tracking || consent) return null;
  return (
    <div
      role="region"
      aria-label="Cookies"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-xl rounded-2xl border border-line-strong bg-surface p-4 shadow-[var(--shadow)]"
    >
      <p className="mb-3 text-sm">
        Podemos usar cookies para saber se você voltou e melhorar o site?{" "}
        <Link href="/privacidade">Saiba mais</Link>
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="button" onClick={() => setConsent("no")}>
          Recusar
        </button>
        <button type="button" className="button primary" onClick={() => setConsent("yes")}>
          Aceitar
        </button>
      </div>
    </div>
  );
}
