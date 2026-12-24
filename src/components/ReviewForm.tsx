"use client";

import { useId, useState } from "react";
import { sendReview } from "@/app/review/actions";
import { CheckIcon, CloseIcon } from "@/components/icons";
import { Turnstile } from "@/components/Turnstile";
import type { Tag } from "@/lib/places";
import type { ReviewResult } from "@/lib/review";
import { slugify } from "@/lib/text";
import { track } from "@/lib/track";

/** Stable, so it runs only when the review step appears: brings it into view and announces it. */
const focusOnMount = (el: HTMLElement | null) => el?.focus();

const MESSAGES: Record<ReviewResult, string> = {
  ok: "Obrigado por contar como foi.",
  duplicate: "Você já avaliou este café hoje.",
  rate_limited: "Muitas avaliações seguidas. Espere um pouco.",
  invalid:
    "Marque pelo menos uma coisa que você gostou. Especialidades: só palavras, até 40 letras.",
  captcha: "Não deu para confirmar que você não é um robô. Tente de novo.",
  error: "Não deu para salvar agora. Tente mais tarde.",
};

export type Picks = { liked: string[]; improve: string[]; dishes: string[]; token: string };

export function ReviewForm({ placeId, ...props }: { placeId: string; tags: Tag[]; dishes: Tag[] }) {
  return (
    <PicksForm
      {...props}
      sentTitle="Avaliação enviada"
      messages={MESSAGES}
      send={(picks) => sendReview({ placeId, ...picks })}
      onSent={() => track("review_sent")}
    />
  );
}

/** The good and bad picks, a last look at them, then `send`. Used by reviews and suggestions. */
export function PicksForm({
  tags,
  dishes,
  sentTitle,
  messages,
  send,
  onSent,
  children,
}: {
  tags: Tag[];
  dishes: Tag[];
  /** Heads the box that replaces the form once sent. */
  sentTitle: string;
  /** What to say for each answer; "ok" goes under `sentTitle`. */
  messages: Record<ReviewResult, string>;
  send: (picks: Picks) => Promise<ReviewResult>;
  onSent: () => void;
  /** Fields shown above the picks. */
  children?: React.ReactNode;
}) {
  const id = useId();
  const [typed, setTyped] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [liked, setLiked] = useState<string[]>([]);
  const [improve, setImprove] = useState<string[]>([]);
  const [token, setToken] = useState("");
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [sending, setSending] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [checking, setChecking] = useState(false);

  /** Puts a typed name among the picks and returns them. A name that is a chip picks the chip. */
  function addItem(name: string) {
    const label = name.trim().replace(/\s+/g, " ");
    const slug = slugify(label);
    const next = { liked, typed };
    const known = [...liked, ...improve, ...typed.map(slugify)];
    if (!slug || known.includes(slug)) return next;
    if (tags.some((t) => t.slug === slug || slugify(t.label) === slug))
      next.liked = [...liked, tags.find((t) => t.slug === slug || slugify(t.label) === slug)!.slug];
    else if (typed.length < 3) next.typed = [...typed, label];
    setLiked(next.liked);
    setTyped(next.typed);
    setDraft("");
    return next;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // A name still in the box counts: people often skip "Adicionar".
    const items = draft.trim() ? addItem(draft) : { liked, typed };
    if (!items.liked.length && !items.typed.length) return setResult("invalid");
    // First look over the picks, then send.
    if (!checking) {
      setResult(null);
      return setChecking(true);
    }
    setSending(true);
    const answer = await send({
      liked: items.liked,
      improve,
      dishes: items.typed,
      token,
    }).catch(() => "error" as const);
    setResult(answer);
    if (answer === "ok") onSent();
    setSending(false);
    // A token works once.
    setToken("");
    setAttempt((n) => n + 1);
  }

  if (result === "ok")
    return (
      <div role="status" className="mt-6 flex gap-3 rounded-2xl border border-line p-4">
        <span className="text-[var(--matcha)]">
          <CheckIcon />
        </span>
        <div>
          <p className="font-semibold">{sentTitle}</p>
          <p className="text-sm text-muted">{messages.ok}</p>
        </div>
      </div>
    );

  const labels = (slugs: string[]) => slugs.map((s) => tags.find((t) => t.slug === s)?.label ?? s);
  const summary = (tone: "good" | "bad", title: string, items: string[]) => (
    <section className={`verdict ${tone}`}>
      <h3 className="font-semibold">{title}</h3>
      {items.length ? (
        <ul className="list-disc pl-5">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>Nada marcado.</p>
      )}
    </section>
  );

  if (checking)
    return (
      <form onSubmit={submit}>
        <h2 ref={focusOnMount} tabIndex={-1}>
          Confira antes de enviar
        </h2>
        {summary("good", "✓ Você gostou", [...labels(liked), ...typed])}
        {summary("bad", "✕ Pode melhorar", labels(improve))}
        <Turnstile key={attempt} onToken={setToken} />
        {result && <p role="alert">{messages[result]}</p>}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            className="button"
            disabled={sending}
            onClick={() => {
              setChecking(false);
              setResult(null);
              setToken("");
            }}
          >
            Corrigir
          </button>
          <button type="submit" className="button primary" disabled={!token || sending}>
            {sending ? "Enviando…" : "Enviar"}
          </button>
        </div>
      </form>
    );

  const group = (title: string, picked: string[], set: (v: string[]) => void, other: string[]) => (
    <fieldset className={set === setLiked ? "good" : "bad"}>
      <legend className="verdict-title mt-6 mb-3 font-display text-lg font-semibold">
        {set === setLiked ? "✓" : "✕"} {title}
      </legend>
      <div className="flex flex-wrap gap-2">
        {tags.map((t) => {
          const on = picked.includes(t.slug);
          return (
            <button
              key={t.slug}
              type="button"
              className="chip"
              aria-pressed={on}
              disabled={!on && other.includes(t.slug)}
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
      {children}
      {group("O que você gostou?", liked, setLiked, improve)}
      <div className="field good">
        <label htmlFor={id}>Alguma especialidade só deste café?</label>
        <p id={`${id}-hint`} className="text-sm font-normal text-muted">
          Aparece no café depois de revisado.
        </p>
        {typed.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {typed.map((name) => (
              <button
                key={name}
                type="button"
                className="chip"
                aria-pressed
                aria-label={`Tirar ${name}`}
                onClick={() => setTyped(typed.filter((n) => n !== name))}
              >
                {name} <CloseIcon size={16} />
              </button>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input
            id={id}
            aria-describedby={`${id}-hint`}
            className="min-w-0 flex-1"
            list={`${id}-list`}
            maxLength={40}
            placeholder={typed.length >= 3 ? "Até 3 por avaliação" : "Ex.: tuna melt"}
            enterKeyHint="done"
            disabled={typed.length >= 3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              addItem(draft);
            }}
          />
          <button type="button" className="button" onClick={() => addItem(draft)}>
            Adicionar
          </button>
        </div>
        <datalist id={`${id}-list`}>
          {dishes.map((d) => (
            <option key={d.slug} value={d.label} />
          ))}
        </datalist>
      </div>
      {group("O que pode melhorar? (opcional)", improve, setImprove, liked)}
      {result && <p role="alert">{messages[result]}</p>}
      <p className="mt-4">
        <button type="submit" className="button primary w-full">
          Revisar avaliação
        </button>
      </p>
    </form>
  );
}
