"use client";

import { useCallback, useState } from "react";
import { Toast } from "@/components/Toast";
import { locate, NO_LOCATION } from "@/lib/locate";
import { friendLink } from "@/lib/meet";
import { track } from "@/lib/track";

const remembered = () => {
  try {
    return localStorage.getItem("name") ?? "";
  } catch {
    return "";
  }
};

/**
 * Copies text that isn't ready yet. Must be called straight from the tap: Safari refuses a clipboard
 * write made after waiting for the location.
 */
function copyLater(text: Promise<string>): Promise<boolean> {
  try {
    const blob = text.then((t) => new Blob([t], { type: "text/plain" }));
    return navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]).then(
      () => true,
      () => false,
    );
  } catch {
    return Promise.resolve(false); // unsupported, or not https
  }
}

/** "Chamar amigo": two taps, because phones only open the share menu straight from a tap. */
export function FriendShare() {
  const [name, setName] = useState(remembered);
  const [link, setLink] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const clearMessage = useCallback(() => setMessage(""), []);

  async function prepare(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const made = locate().then((at) => friendLink(window.location.origin, at, name));
    const copied = copyLater(made);
    try {
      setLink(await made);
      track("link_shared", { kind: "friend" });
      setMessage((await copied) ? "Link copiado." : "Link criado. Toque em “Enviar link”.");
      try {
        localStorage.setItem("name", name.trim());
      } catch {
        // Only a convenience.
      }
    } catch {
      setMessage(NO_LOCATION);
    }
    setBusy(false);
  }

  async function send() {
    try {
      if (navigator.share) await navigator.share({ title: "Bora um Café?", url: link });
      else {
        await navigator.clipboard.writeText(link);
        setMessage("Link copiado.");
      }
    } catch (e) {
      // Closing the share menu is not an error.
      if ((e as Error).name !== "AbortError") setMessage("Não deu para compartilhar.");
    }
  }

  return (
    <div className="pointer-events-auto w-full max-w-xl rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow)]">
      <h2 className="mt-0">Chamar amigo</h2>
      <p className="text-sm text-muted">
        O link mostra onde você está (com uns 100 m de folga) para quem o receber.
      </p>
      <form onSubmit={prepare} className="field mb-0">
        <label htmlFor="my-name">Seu nome</label>
        <input
          id="my-name"
          maxLength={30}
          autoComplete="given-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setLink("");
          }}
        />
        {link ? (
          <button type="button" className="button primary" onClick={send}>
            Enviar link
          </button>
        ) : (
          <button type="submit" className="button primary" disabled={busy}>
            {busy ? "Localizando…" : "Criar link com minha localização"}
          </button>
        )}
      </form>
      <Toast message={message} onDone={clearMessage} />
    </div>
  );
}
