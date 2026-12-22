"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

/** A short notice at the bottom of the screen. Stays mounted so screen readers announce it. */
export function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(onDone, 4000);
    return () => clearTimeout(id);
  }, [message, onDone]);
  // On <body>: inside the sliding card, "fixed" would be measured from the card, off screen.
  // Only rendered by components that never run on the server.
  return createPortal(
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-30 flex justify-center px-4"
    >
      {message && (
        <p className="rounded-full bg-ink px-4 py-2 text-center text-sm font-semibold text-bg shadow-[var(--shadow)]">
          {message}
        </p>
      )}
    </div>,
    document.body,
  );
}
