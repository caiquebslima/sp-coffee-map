"use client";

import { useState } from "react";
import { Drawer } from "vaul";
import { ReviewForm } from "@/components/ReviewForm";
import { mapsLink } from "@/lib/filter";
import type { Place, Tag } from "@/lib/places";

export function PlaceSheet({
  place,
  places,
  tags,
  onSelect,
}: {
  place: Place | null;
  places: Place[];
  tags: Tag[];
  onSelect: (slug: string | null) => void;
}) {
  const [reviewing, setReviewing] = useState<string | null>(null);
  const labels = (slugs: string[]) =>
    tags.filter((t) => slugs.includes(t.slug)).map((t) => t.label);
  const others = places.filter((p) => p.brandId === place?.brandId && p.id !== place?.id);

  return (
    <Drawer.Root open={place !== null} onOpenChange={(open) => !open && onSelect(null)}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 bg-black/30" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-2xl border-t border-[var(--line)] bg-[var(--bg)]">
          {place && (
            <div className="overflow-auto p-4">
              <Drawer.Title className="text-lg font-bold">
                {place.brand}
                {place.unit ? ` · ${place.unit}` : ""}
              </Drawer.Title>
              <Drawer.Description>
                {place.address}
                {place.neighborhood ? `, ${place.neighborhood}` : ""}
              </Drawer.Description>
              {place.badges.length > 0 && (
                <ul aria-label="Destaques" className="mt-3 flex flex-wrap gap-2">
                  {labels(place.badges).map((l) => (
                    <li key={l} className="chip">
                      {l}
                    </li>
                  ))}
                </ul>
              )}
              {place.improve.length > 0 && (
                <p className="mt-3">Pode melhorar: {labels(place.improve).join(", ")}</p>
              )}
              <p className="mt-3 flex flex-wrap gap-2">
                <a className="button" href={mapsLink(place)} target="_blank" rel="noreferrer">
                  Google Maps
                </a>
                {place.instagram && (
                  <a className="button" href={place.instagram} target="_blank" rel="noreferrer">
                    Instagram
                  </a>
                )}
              </p>
              {others.length > 0 && (
                <>
                  <h2>Outras unidades</h2>
                  <p className="flex flex-wrap gap-2">
                    {others.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="button"
                        onClick={() => onSelect(p.slug)}
                      >
                        {p.unit ?? p.address}
                      </button>
                    ))}
                  </p>
                </>
              )}
              {reviewing === place.id ? (
                <ReviewForm key={place.id} placeId={place.id} tags={tags} />
              ) : (
                <p className="mt-4">
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => setReviewing(place.id)}
                  >
                    Avaliar
                  </button>
                </p>
              )}
            </div>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
