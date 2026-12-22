"use client";

import { useEffect, useRef, useState } from "react";
import { DownIcon, FilterIcon } from "@/components/icons";
import type { Tag } from "@/lib/places";
import { track } from "@/lib/track";

const SHOWN = 3;

// The button growing into the panel, from the corner where it sits. Played backwards to close.
const EXPAND = [
  { clipPath: "inset(0 55% 80% 0 round 1.75rem)", opacity: 0.4 },
  { clipPath: "inset(0 0 0 0 round 1.75rem)", opacity: 1 },
];
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const TIMING = { duration: 220, easing: "ease-out" };

/**
 * Closed: one button ("O que você procura?", or how many filters are on). Open: the chips in its
 * place, until a tap anywhere else. "Mais" shows the rest.
 */
export function FilterChips({
  tags,
  selected,
  onChange,
  overCard,
  children,
}: {
  tags: Tag[];
  selected: string[];
  onChange: (next: string[]) => void;
  /** A café card covers the lower half of the screen: stay above it. */
  overCard: boolean;
  /** Shown beside the button while the filters are closed. */
  children?: React.ReactNode;
}) {
  const [shown, setShown] = useState(false);
  const [all, setAll] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const count = selected.length;
  // Closed to the first few, picked ones stay in sight; open, the order doesn't move under the finger.
  const visible = all ? tags : tags.filter((t, i) => i < SHOWN || selected.includes(t.slug));

  useEffect(() => {
    const el = panel.current;
    if (!shown || !el) return;
    if (!still()) el.animate(EXPAND, TIMING);
    const close = () => {
      if (still()) return setShown(false);
      el.style.pointerEvents = "none"; // a second tap goes to the map, not to the leaving panel
      // "forwards" keeps it hidden until React removes it.
      el.animate(EXPAND, { ...TIMING, direction: "reverse", fill: "forwards" }).onfinish = () =>
        setShown(false);
    };
    const outside = (e: PointerEvent) => {
      if (!el.contains(e.target as Node)) close();
    };
    const escape = (e: KeyboardEvent) => e.key === "Escape" && close();
    // Capture: the map and the card may stop the event on its way up.
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape);
    };
  }, [shown]);

  // The two keys matter: without them React hands the faded-out panel element to the button.
  if (!shown)
    return (
      <div key="closed" className="flex w-full max-w-xl gap-2">
        <button
          type="button"
          className={`button pointer-events-auto !text-sm shadow-[var(--shadow)] ${
            count ? "primary" : "bg-surface"
          }`}
          aria-expanded={false}
          onClick={() => setShown(true)}
        >
          <FilterIcon size={18} />
          {count === 0 ? "O que você procura?" : `${count} ${count === 1 ? "filtro" : "filtros"}`}
        </button>
        {children}
      </div>
    );

  return (
    <div
      key="open"
      ref={panel}
      role="group"
      aria-label="Filtros"
      className={`no-scrollbar pointer-events-auto flex w-full max-w-xl flex-col gap-2 overflow-y-auto rounded-[1.75rem] border border-line bg-surface p-2 shadow-[var(--shadow)] ${
        overCard ? "max-h-[calc(50dvh-5rem)]" : "max-h-[calc(100dvh-8rem)]"
      }`}
    >
      <div className="flex shrink-0 flex-wrap gap-2">
        {visible.map((t) => {
          const on = selected.includes(t.slug);
          return (
            <button
              key={t.slug}
              type="button"
              className="chip grow !text-sm"
              aria-pressed={on}
              onClick={() => {
                if (!on) track("filter_used", { filter: t.slug });
                onChange(on ? selected.filter((s) => s !== t.slug) : [...selected, t.slug]);
              }}
            >
              {t.label}
            </button>
          );
        })}
        {tags.length > SHOWN && (
          <button
            type="button"
            className="chip grow !text-sm text-muted"
            aria-expanded={all}
            onClick={() => setAll(!all)}
          >
            {all ? "Menos" : "Mais"}
            <span className={all ? "rotate-180" : ""}>
              <DownIcon size={16} />
            </span>
          </button>
        )}
      </div>
      {count > 0 && (
        // Below a line and dark, unlike any chip, so it isn't tapped by mistake.
        <div className="flex shrink-0 justify-end border-t border-line pt-2">
          <button
            type="button"
            className="button !border-ink !bg-ink !text-sm !text-bg"
            onClick={() => onChange([])}
          >
            Limpar filtros
          </button>
        </div>
      )}
    </div>
  );
}
