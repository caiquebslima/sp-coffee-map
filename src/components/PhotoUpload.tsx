"use client";

import { useState } from "react";
import { sendPhoto } from "@/app/photo/actions";
import { Turnstile } from "@/components/Turnstile";
import type { PhotoResult } from "@/lib/photo";
import { shrink } from "@/lib/shrink";
import { track } from "@/lib/track";

const MESSAGES: Record<PhotoResult, string> = {
  ok: "Obrigado! A foto aparece depois de revisada.",
  taken: "Este café já tem uma foto.",
  full: "Já há fotos deste café esperando revisão.",
  rate_limited: "Muitos envios seguidos. Espere um pouco.",
  invalid: "Não deu para usar essa imagem. Tente outra foto.",
  captcha: "Não deu para confirmar que você não é um robô. Tente de novo.",
  error: "Não deu para enviar agora. Tente mais tarde.",
};

/** Offered only while a café has no photo. */
export function PhotoUpload({ placeId }: { placeId: string }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<PhotoResult | null>(null);
  const [sending, setSending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setSending(true);
    let answer: PhotoResult;
    try {
      const form = new FormData();
      form.set("placeId", placeId);
      form.set("token", token);
      form.set("photo", await shrink(file).catch(() => file));
      answer = await sendPhoto(form);
    } catch {
      answer = "error";
    }
    setResult(answer);
    if (answer === "ok") track("photo_sent");
    setSending(false);
    setToken("");
    setAttempt((n) => n + 1);
  }

  if (result === "ok")
    return (
      <p role="status" className="badge mt-4 !rounded-2xl !py-3">
        {MESSAGES.ok}
      </p>
    );
  if (!open)
    return (
      <button type="button" className="button mt-4 w-full" onClick={() => setOpen(true)}>
        Adicionar foto da fachada
      </button>
    );

  return (
    <form onSubmit={submit}>
      <label className="field">
        Foto da fachada, tirada da rua
        <span className="text-sm font-normal text-muted">
          Só a frente do café, sem pessoas em destaque. Envie apenas fotos tiradas por você: ao
          enviar, você autoriza o uso no site.
        </span>
        <input
          type="file"
          accept="image/*"
          required
          className="py-3"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </label>
      <Turnstile key={attempt} onToken={setToken} />
      {result && <p role="alert">{MESSAGES[result]}</p>}
      <button type="submit" className="button primary w-full" disabled={!file || !token || sending}>
        {sending ? "Enviando…" : "Enviar foto"}
      </button>
    </form>
  );
}
