"use client";

import { useCallback, useRef, useState } from "react";
import Script from "next/script";
import { sendReview } from "@/app/review/actions";
import type { Tag } from "@/lib/places";
import type { ReviewResult } from "@/lib/review";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: Record<string, unknown>) => string;
      reset: (id: string) => void;
    };
  }
}

const MESSAGES: Record<ReviewResult, string> = {
  ok: "Obrigado! Sua avaliação foi registrada.",
  duplicate: "Você já avaliou este café hoje.",
  rate_limited: "Muitas avaliações seguidas. Espere um pouco.",
  invalid: "Escolha de 1 a 5 itens do que você gostou.",
  captcha: "Não deu para confirmar que você não é um robô. Tente de novo.",
  error: "Não deu para salvar agora. Tente mais tarde.",
};

export function ReviewForm({ placeId, tags }: { placeId: string; tags: Tag[] }) {
  const [liked, setLiked] = useState<string[]>([]);
  const [improve, setImprove] = useState<string[]>([]);
  const [token, setToken] = useState("");
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [widgetFailed, setWidgetFailed] = useState(false);
  const [sending, setSending] = useState(false);
  const widget = useRef<string | null>(null);

  const mount = useCallback((el: HTMLDivElement | null) => {
    if (!el || widget.current || !window.turnstile) return;
    widget.current = window.turnstile.render(el, {
      sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
      callback: setToken,
      "expired-callback": () => setToken(""),
      "error-callback": () => setWidgetFailed(true),
    });
  }, []);
  const [ready, setReady] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!liked.length) return setResult("invalid");
    setSending(true);
    const answer = await sendReview({ placeId, liked, improve, token }).catch(
      () => "error" as const,
    );
    setResult(answer);
    setSending(false);
    // A token works once.
    setToken("");
    if (widget.current) window.turnstile?.reset(widget.current);
  }

  if (result === "ok") return <p role="status">{MESSAGES.ok}</p>;

  const group = (
    title: string,
    picked: string[],
    set: (v: string[]) => void,
    other: string[],
  ) => (
    <fieldset>
      <legend className="mt-4 mb-2 font-bold">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {tags.map((t) => {
          const on = picked.includes(t.slug);
          return (
            <button
              key={t.slug}
              type="button"
              className="chip"
              aria-pressed={on}
              disabled={!on && (picked.length >= 5 || other.includes(t.slug))}
              style={{ opacity: !on && other.includes(t.slug) ? 0.4 : 1 }}
              onClick={() => set(on ? picked.filter((s) => s !== t.slug) : [...picked, t.slug])}
            >
              {t.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );

  return (
    <form onSubmit={submit}>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
        onError={() => setWidgetFailed(true)}
      />
      {group("O que você gostou?", liked, setLiked, improve)}
      {group("O que pode melhorar? (opcional)", improve, setImprove, liked)}
      {ready && <div ref={mount} className="my-3" />}
      {widgetFailed && (
        <p role="alert">A verificação não carregou. Desative bloqueadores e recarregue a página.</p>
      )}
      {result && <p role="alert">{MESSAGES[result]}</p>}
      <p className="mt-3">
        <button type="submit" className="button primary" disabled={!token || sending}>
          {sending ? "Enviando…" : "Enviar avaliação"}
        </button>
      </p>
    </form>
  );
}
