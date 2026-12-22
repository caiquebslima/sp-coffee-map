"use client";

import { useState } from "react";
import { CloseIcon } from "@/components/icons";
import type { Place, Tag } from "@/lib/places";
import { searchPlaces, specialties } from "@/lib/search";

export function SearchPlaces({
  places,
  dishes,
  onSelect,
  onClose,
}: {
  places: Place[];
  dishes: Tag[];
  onSelect: (slug: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const found = searchPlaces(places, query, dishes);
  return (
    <div className="pointer-events-auto w-full max-w-xl rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow)]">
      <form
        role="search"
        className="field my-0"
        onSubmit={(e) => {
          e.preventDefault();
          if (found[0]) onSelect(found[0].slug);
        }}
      >
        <span className="flex gap-2">
          <input
            type="search"
            autoFocus
            enterKeyHint="search"
            aria-label="Café ou especialidade"
            placeholder="Café ou especialidade"
            className="min-w-0 flex-1"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && onClose()}
          />
          <button type="button" className="icon-button" aria-label="Fechar" onClick={onClose}>
            <CloseIcon />
          </button>
        </span>
      </form>
      {found.length > 0 && (
        <ul className="no-scrollbar mt-2 flex max-h-[45dvh] flex-col gap-2 overflow-y-auto">
          {found.slice(0, 20).map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-left"
                onClick={() => onSelect(p.slug)}
              >
                <span className="block font-semibold">
                  {p.brand}
                  {p.unit ? ` · ${p.unit}` : ""}
                </span>
                <span className="block text-sm text-muted">{p.address}</span>
                {p.dishes.length > 0 && (
                  <span className="block text-sm">{specialties(p, dishes).join(", ")}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      {query.trim().length >= 2 && found.length === 0 && (
        <p role="status" className="mt-2 text-sm">
          Nada encontrado no mapa.
        </p>
      )}
    </div>
  );
}
