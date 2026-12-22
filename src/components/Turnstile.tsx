"use client";

import { useCallback, useState } from "react";
import Script from "next/script";
import { useTheme } from "@/lib/theme";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: Record<string, unknown>) => string;
      remove: (id: string) => void;
    };
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** The robot check. A token works once: give the component a new `key` to get another. */
export function Turnstile({ onToken }: { onToken: (token: string) => void }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const theme = useTheme();

  const mount = useCallback(
    (el: HTMLDivElement | null) => {
      if (!SITE_KEY || !el || !window.turnstile) return;
      const id = window.turnstile.render(el, {
        sitekey: SITE_KEY,
        callback: onToken,
        theme,
        size: "flexible",
        "expired-callback": () => onToken(""),
        "error-callback": () => setFailed(true),
      });
      return () => window.turnstile?.remove(id);
    },
    [theme, onToken],
  );

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
        onError={() => setFailed(true)}
      />
      {ready && <div ref={mount} className="my-3" />}
      {!SITE_KEY && <p role="alert">A verificação contra robôs está indisponível.</p>}
      {failed && (
        <p role="alert">A verificação não carregou. Desative bloqueadores e recarregue a página.</p>
      )}
    </>
  );
}
