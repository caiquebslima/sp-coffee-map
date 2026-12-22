"use client";

import { useState } from "react";
import { CloseIcon } from "@/components/icons";
import { locate, NO_LOCATION } from "@/lib/locate";
import { type Friend, meetSuggestions, type Point } from "@/lib/meet";
import type { Place } from "@/lib/places";

const km = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;

/** Shown to whoever opened a friend's link: cafés that are a fair trip for both. */
export function FriendBanner({
  friend,
  me,
  places,
  onMe,
  onSelect,
  onDismiss,
}: {
  friend: Friend;
  me: Point | null;
  places: Place[];
  onMe: (at: Point) => void;
  onSelect: (slug: string) => void;
  onDismiss: () => void;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="pointer-events-auto w-full max-w-xl rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow)]">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold">{friend.name} está no mapa</p>
        <button type="button" className="icon-button" aria-label="Fechar" onClick={onDismiss}>
          <CloseIcon />
        </button>
      </div>
      {me ? (
        <ul className="flex flex-col gap-2">
          {meetSuggestions(places, me, friend).map(({ place, mine, theirs }) => (
            <li key={place.id}>
              <button
                type="button"
                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-left"
                onClick={() => onSelect(place.slug)}
              >
                <span className="block font-semibold">
                  {place.brand}
                  {place.unit ? ` · ${place.unit}` : ""}
                </span>
                <span className="text-sm text-muted">
                  {km(mine)} de você · {km(theirs)} de {friend.name}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <button
          type="button"
          className="button primary w-full"
          onClick={() => {
            setFailed(false);
            locate().then(onMe, () => setFailed(true));
          }}
        >
          Achar um café no meio
        </button>
      )}
      {failed && (
        <p role="alert" className="mt-2 text-sm">
          {NO_LOCATION}
        </p>
      )}
    </div>
  );
}
