"use client";

import { useState } from "react";
import { savePhoto } from "@/app/admin/actions";
import { shrink } from "@/lib/shrink";

/** The owner's upload: shrinks in the browser and publishes at once. */
export function PhotoForm({ placeId }: { placeId: string }) {
  const [status, setStatus] = useState("");

  async function send(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    setStatus("Enviando…");
    try {
      const form = new FormData();
      form.set("placeId", placeId);
      form.set("photo", await shrink(file).catch(() => file));
      setStatus((await savePhoto(form)) ?? "Foto publicada.");
    } catch {
      setStatus("Não deu para enviar a foto.");
    }
    input.value = "";
  }

  return (
    <label className="field">
      Enviar foto da fachada (substitui a atual)
      <input type="file" accept="image/*" className="py-3" onChange={(e) => send(e.target)} />
      {status && <span role="status">{status}</span>}
    </label>
  );
}
