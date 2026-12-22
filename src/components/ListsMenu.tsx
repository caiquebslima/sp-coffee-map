"use client";

import { CloseIcon } from "@/components/icons";
import { removeList, VISITED, WANT } from "@/lib/lists";
import { useLists } from "@/lib/use-lists";

/** Picks which list the map shows. */
export function ListsMenu({ onPick }: { onPick: (name: string) => void }) {
  const [data, update] = useLists();
  const rows = [
    ...data.lists.map((l) => ({ name: l.name, count: l.places.length, custom: l.name !== WANT })),
    { name: VISITED, count: data.visited.length, custom: false },
  ];
  return (
    <div className="pointer-events-auto w-full max-w-xl rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow)]">
      <h2 className="mt-0">Minhas listas</h2>
      <ul className="flex max-h-[50dvh] flex-col gap-2 overflow-y-auto">
        {rows.map((r) => (
          <li key={r.name} className="flex gap-2">
            <button
              type="button"
              className="button flex-1 !justify-between"
              onClick={() => onPick(r.name)}
            >
              <span className="truncate">{r.name}</span>
              <span className="text-muted">{r.count}</span>
            </button>
            {r.custom && (
              <button
                type="button"
                className="icon-button"
                aria-label={`Apagar a lista ${r.name}`}
                onClick={() =>
                  window.confirm(`Apagar a lista “${r.name}”?`) &&
                  update((d) => removeList(d, r.name))
                }
              >
                <CloseIcon />
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-muted">As listas ficam salvas só neste aparelho.</p>
    </div>
  );
}
