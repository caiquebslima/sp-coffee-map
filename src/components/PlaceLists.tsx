"use client";

import { useState } from "react";
import { BookmarkIcon, CheckIcon } from "@/components/icons";
import { addList, toggleIn, toggleVisited, WANT } from "@/lib/lists";
import { useLists } from "@/lib/use-lists";

/** "Quero ir", "Já fui" and the visitor's own lists, for one café. */
export function PlaceLists({ slug }: { slug: string }) {
  const [data, update] = useLists();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const has = (list: string) => data.lists.find((l) => l.name === list)?.places.includes(slug);
  const visited = data.visited.includes(slug);

  function create() {
    if (!name.trim()) return;
    update((d) => {
      const next = addList(d, name);
      // A name that already exists (in any case) just receives the café.
      const list = next.lists.find(
        (l) => l.name.toLowerCase() === name.trim().slice(0, 30).toLowerCase(),
      );
      // None when the name is taken by "Já fui".
      return !list || list.places.includes(slug) ? next : toggleIn(next, list.name, slug);
    });
    setName("");
  }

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
          className="chip !px-2 text-center leading-tight"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          Adicionar à lista
        </button>
      </div>
      {open && (
        <div className="mt-2 rounded-2xl border border-line bg-bg p-3">
          <div className="flex flex-wrap gap-2 empty:hidden">
            {data.lists
              .filter((l) => l.name !== WANT)
              .map((l) => (
                <button
                  key={l.name}
                  type="button"
                  className="chip"
                  aria-pressed={Boolean(has(l.name))}
                  onClick={() => update((d) => toggleIn(d, l.name, slug))}
                >
                  {l.name}
                </button>
              ))}
          </div>
          <form
            className="field mb-0"
            onSubmit={(e) => {
              e.preventDefault();
              create();
            }}
          >
            <label htmlFor="new-list">Nova lista</label>
            <span className="flex gap-2">
              <input
                id="new-list"
                className="min-w-0 flex-1"
                placeholder="Ex.: Favoritos"
                maxLength={30}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button type="submit" className="button">
                Criar
              </button>
            </span>
          </form>
        </div>
      )}
    </div>
  );
}
