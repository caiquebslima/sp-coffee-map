"use client";

import { useCallback, useState } from "react";
import { LocateIcon } from "@/components/icons";
import { Toast } from "@/components/Toast";
import { inSaoPaulo } from "@/lib/geo";
import { locate, NO_LOCATION } from "@/lib/locate";
import type { Point } from "@/lib/meet";

const OUTSIDE = "Você está fora de São Paulo. O mapa fica no centro da cidade.";

/** "Onde estou". Switched off for people outside the city, whose position is no use on this map. */
export function LocateButton({
  me,
  onLocate,
  onShow,
}: {
  me: Point | null;
  /** A fresh reading, wherever it is. */
  onLocate: (at: Point) => void;
  /** Moves the map there; only for positions in the city. */
  onShow: (at: Point) => void;
}) {
  const [message, setMessage] = useState("");
  const clear = useCallback(() => setMessage(""), []);
  const outside = me !== null && !inSaoPaulo(me);

  async function go() {
    if (outside) return setMessage(OUTSIDE);
    try {
      const at = await locate();
      onLocate(at);
      if (inSaoPaulo(at)) onShow(at);
      else setMessage(OUTSIDE);
    } catch {
      setMessage(NO_LOCATION);
    }
  }

  return (
    <>
      {/* aria-disabled, not disabled: a tap still says why it does nothing. */}
      <button
        type="button"
        className="icon-button absolute right-2.5 bottom-[calc(3rem+env(safe-area-inset-bottom))] z-10 border border-line bg-surface shadow-[var(--shadow)] aria-disabled:opacity-40"
        aria-label="Mostrar onde estou"
        aria-disabled={outside}
        onClick={go}
      >
        <LocateIcon />
      </button>
      {message && <Toast message={message} onDone={clear} />}
    </>
  );
}
