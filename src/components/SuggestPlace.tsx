"use client";

import { useState } from "react";
import { sendSuggestion } from "@/app/suggest/actions";
import { Turnstile } from "@/components/Turnstile";
import type { Place } from "@/lib/places";
import type { SuggestionResult } from "@/lib/suggestion";
import { slugify } from "@/lib/text";
import { track } from "@/lib/track";

const MESSAGES: Record<SuggestionResult, string> = {
  ok: "Obrigado! Vamos conferir antes de colocar no mapa.",
  duplicate: "Essa sugestão já foi enviada.",
  rate_limited: "Muitos envios seguidos. Espere um pouco.",
  invalid: "Confira o nome e o endereço. Links não são aceitos.",
  captcha: "Não deu para confirmar que você não é um robô. Tente de novo.",
  error: "Não deu para enviar agora. Tente mais tarde.",
};

export function SuggestPlace({
  places,
  onSelect,
}: {
  places: Place[];
  /** Opens a café that is already on the map. */
  onSelect: (slug: string) => void;
}) {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<SuggestionResult | null>(null);
  const [sending, setSending] = useState(false);

  const term = slugify(name);
  const known = term.length < 3 ? [] : places.filter((p) => slugify(p.brand).includes(term));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    const answer = await sendSuggestion({ name, address, token }).catch(() => "error" as const);
    setResult(answer);
    if (answer === "ok") track("cafe_suggested");
    setSending(false);
    setToken("");
    setAttempt((n) => n + 1);
  }

  return (
    <div className="no-scrollbar pointer-events-auto max-h-[calc(100dvh-6rem)] w-full max-w-xl overflow-y-auto rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow)]">
      <h2 className="mt-0">Sugerir um café</h2>
      {result === "ok" ? (
        <p role="status">{MESSAGES.ok}</p>
      ) : (
        <form onSubmit={submit}>
          <label className="field">
            Nome
            <input
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {known.length > 0 && (
            <div className="text-sm">
              <p className="mb-2 font-semibold">Já está no mapa?</p>
              <div className="flex flex-wrap gap-2">
                {known.slice(0, 4).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="chip"
                    onClick={() => onSelect(p.slug)}
                  >
                    {p.brand}
                    {p.unit ? ` · ${p.unit}` : ""}
                  </button>
                ))}
              </div>
            </div>
          )}
          <label className="field">
            Endereço
            <input
              required
              minLength={5}
              maxLength={160}
              autoComplete="off"
              placeholder="Rua, número e bairro"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </label>
          <Turnstile key={attempt} onToken={setToken} />
          {result && <p role="alert">{MESSAGES[result]}</p>}
          <button type="submit" className="button primary w-full" disabled={!token || sending}>
            {sending ? "Enviando…" : "Enviar sugestão"}
          </button>
        </form>
      )}
    </div>
  );
}
