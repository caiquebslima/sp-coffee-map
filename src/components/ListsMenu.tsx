"use client";

import { useState } from "react";
import { TrashIcon } from "@/components/icons";
import { ConfirmDelete } from "@/components/ListsDialog";
import { removeList, VISITED, WANT } from "@/lib/lists";
import { useLists } from "@/lib/use-lists";

/** Picks which list the map shows. */
export function ListsMenu({ onPick }: { onPick: (name: string) => void }) {
  const [data, update] = useLists();
  const [asking, setAsking] = useState<string | null>(null);
  const rows = [
    ...data.lists.map((l) => ({ name: l.name, count: l.places.length, custom: l.name !== WANT })),
    { name: VISITED, count: data.visited.length, custom: false },
  ];
  return (
    <div className="pointer-events-auto w-full max-w-xl rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow)]">
      <h2 className="mt-0">Minhas listas</h2>
      <ul className="flex max-h-[50dvh] flex-col gap-2 overflow-y-auto">
        {rows.map((r) => (
          <li key={r.name} className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              className="button flex-1 !justify-between"
              onClick={() => onPick(r.name)}
            >
              <span className="truncate">{r.name}</span>
              <span className="text-muted">{r.count}</span>
            </button>
            {r.custom &&
              (asking === r.name ? (
                <ConfirmDelete
                  onNo={() => setAsking(null)}
                  onYes={() => update((d) => removeList(d, r.name))}
                />
              ) : (
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Apagar a lista ${r.name}`}
                  onClick={() => setAsking(r.name)}
                >
                  <TrashIcon />
                </button>
              ))}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-muted">As listas ficam salvas só neste aparelho.</p>
    </div>
  );
}
