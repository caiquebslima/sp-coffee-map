"use client";

import { useCallback, useState } from "react";
import { ShareIcon } from "@/components/icons";
import { Toast } from "@/components/Toast";

/** Copies the link and opens the phone's share menu in one tap. */
export function ShareButton({
  path,
  title,
  label,
}: {
  path: string;
  title: string;
  label: string;
}) {
  const [message, setMessage] = useState("");
  const clear = useCallback(() => setMessage(""), []);

  function share() {
    const url = window.location.origin + path;
    // Both start inside the tap: browsers refuse them once it is over.
    const copied = navigator.clipboard?.writeText(url).then(
      () => true,
      () => false,
    );
    navigator.share?.({ title, url }).catch(() => {}); // closing the menu rejects too
    Promise.resolve(copied).then((ok) =>
      setMessage(ok ? "Link copiado." : "Não deu para copiar o link."),
    );
  }

  return (
    <>
      <button type="button" className="icon-button shrink-0" aria-label={label} onClick={share}>
        <ShareIcon />
      </button>
      <Toast message={message} onDone={clear} />
    </>
  );
}
