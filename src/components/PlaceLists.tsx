"use client";

import { useState } from "react";
import { BookmarkIcon, CheckIcon, PlusIcon } from "@/components/icons";
import { ListsDialog } from "@/components/ListsDialog";
import { toggleIn, toggleVisited, WANT } from "@/lib/lists";
import type { Place } from "@/lib/places";
import { useLists } from "@/lib/use-lists";

/** "Quero ir" and "Já fui" in one tap; "Lista" opens the window with all of them. */
export function PlaceLists({ place, places }: { place: Place; places: Place[] }) {
  const [data, update] = useLists();
  const [open, setOpen] = useState(false);
  const slug = place.slug;
  const has = (list: string) => data.lists.find((l) => l.name === list)?.places.includes(slug);
  const visited = data.visited.includes(slug);

  return (
    <div className="mt-2">
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          className="chip !px-2"
          aria-pressed={Boolean(has(WANT))}
          onClick={() => update((d) => toggleIn(d, WANT, slug))}
        >
          <BookmarkIcon size={18} />
          {WANT}
        </button>
        <button
          type="button"
          className="chip !px-2"
          aria-pressed={visited}
          onClick={() => update((d) => toggleVisited(d, slug))}
        >
          <CheckIcon size={18} />
          Já fui
        </button>
        <button
          type="button"
          className="chip !px-2"
          aria-haspopup="dialog"
          aria-label="Adicionar à lista"
          onClick={() => setOpen(true)}
        >
          <PlusIcon size={18} />
          Lista
        </button>
      </div>
      {open && <ListsDialog place={place} places={places} onClose={() => setOpen(false)} />}
    </div>
  );
}
