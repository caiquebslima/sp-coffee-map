"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { FilterChips } from "@/components/FilterChips";
import { PlaceSheet } from "@/components/PlaceSheet";
import { filterPlaces } from "@/lib/filter";
import type { Place, Tag } from "@/lib/places";

// The map library is large: it loads after the first page.
const CafeMap = dynamic(() => import("@/components/CafeMap").then((m) => m.CafeMap), {
  ssr: false,
});

export function Home({ places, tags }: { places: Place[]; tags: Tag[] }) {
  const slug = useSearchParams().get("cafe");
  const [chips, setChips] = useState<string[]>([]);
  const [mapFailed, setMapFailed] = useState(false);
  const visible = useMemo(() => filterPlaces(places, chips), [places, chips]);
  const selected = places.find((p) => p.slug === slug) ?? null;

  // history.pushState keeps the address shareable without reloading the map.
  const select = useCallback((next: string | null) => {
    window.history.pushState(null, "", next ? `/?cafe=${next}` : "/");
  }, []);
  const fail = useCallback(() => setMapFailed(true), []);

  return (
    <main className="flex h-dvh flex-col">
      <h1 className="sr-only">Bora um Café? Mapa dos cafés de São Paulo</h1>
      <FilterChips tags={tags} selected={chips} onChange={setChips} />
      {visible.length === 0 && chips.length > 0 && (
        <p role="status" className="px-3 py-2">
          Nenhum café com tudo isso ainda.{" "}
          <button type="button" className="button" onClick={() => setChips(chips.slice(0, -1))}>
            Tirar “{tags.find((t) => t.slug === chips.at(-1))?.label}”
          </button>
        </p>
      )}
      <div className="relative min-h-0 flex-1">
        {mapFailed ? (
          <div className="h-full overflow-auto px-4">
            <p className="py-2">O mapa não carregou. Aqui está a lista:</p>
            <ul>
              {visible.map((p) => (
                <li key={p.id}>
                  <button type="button" className="min-h-11 text-left" onClick={() => select(p.slug)}>
                    {p.brand}
                    {p.unit ? ` · ${p.unit}` : ""} ({p.address})
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <CafeMap places={visible} onSelect={select} onFail={fail} />
        )}
      </div>
      <p className="px-3 py-1 text-sm">
        <Link href="/privacidade">Privacidade</Link>
      </p>
      <PlaceSheet place={selected} places={places} tags={tags} onSelect={select} />
    </main>
  );
}
