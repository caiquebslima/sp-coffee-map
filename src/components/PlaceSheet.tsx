"use client";

// Behaves like the venue sheet of mapa-dos-shows-da-cena: no dimming, the map stays usable, two
// heights, and "‹ ›" to walk to the neighbouring places.
import { useState } from "react";
import { Drawer } from "vaul";
import { CopyButton } from "@/components/CopyButton";
import { CloseIcon, CupIcon, InstagramIcon, NextIcon, PinIcon, PrevIcon } from "@/components/icons";
import { PlaceLists } from "@/components/PlaceLists";
import { ReviewForm } from "@/components/ReviewForm";
import { ShareButton } from "@/components/ShareButton";
import { mapsLink } from "@/lib/filter";
import type { Place, Tag } from "@/lib/places";
import { proximityTour, stepTour } from "@/lib/tour";

const PEEK = 0.5;
const EXPANDED = 0.9;
// Visitors' word is no guarantee for someone with an allergy: say so next to these.
const DIETARY = ["opcoes-sem-gluten", "opcoes-sem-lactose"];
const fullName = (p: Place) => (p.unit ? `${p.brand} · ${p.unit}` : p.brand);

export function PlaceSheet({
  place,
  places,
  visible,
  tags,
  dishes,
  onSelect,
}: {
  place: Place | null;
  places: Place[];
  /** The places the filters let through: what "‹ ›" walks. */
  visible: Place[];
  tags: Tag[];
  /** Approved typed items: names for the sheet, suggestions for the form. */
  dishes: Tag[];
  onSelect: (slug: string | null) => void;
}) {
  const [snap, setSnap] = useState<number | string | null>(PEEK);
  const [reviewing, setReviewing] = useState<string | null>(null);
  if (!place) return null;

  const expanded = snap === EXPANDED;
  const labels = (slugs: string[]) =>
    tags.filter((t) => slugs.includes(t.slug)).map((t) => t.label);
  // Highlights (matcha) and everything else someone liked, most liked first.
  const liked = tags
    .filter((t) => place.badges.includes(t.slug) || place.likes[t.slug])
    .sort((a, b) => (place.likes[b.slug] ?? 0) - (place.likes[a.slug] ?? 0));
  const others = places.filter((p) => p.brandId === place.brandId && p.id !== place.id);
  // A shared link can open a place the filters hide: then walk all of them.
  const walk = visible.some((p) => p.id === place.id) ? visible : places;
  const tour = proximityTour(walk.map((p) => ({ id: p.slug, x: p.lng, y: p.lat })));

  const step = (dir: 1 | -1, label: string) => {
    const next = walk.find((p) => p.slug === stepTour(tour, place.slug, dir));
    return (
      next && (
        <button
          type="button"
          className="icon-button border border-line"
          aria-label={`${label}: ${fullName(next)}`}
          onClick={() => onSelect(next.slug)}
        >
          {dir < 0 ? <PrevIcon /> : <NextIcon />}
        </button>
      )
    );
  };

  return (
    <Drawer.Root
      open
      modal={false}
      // vaul's own keyboard handling loses track after the first time and leaves inputs unreachable.
      repositionInputs={false}
      snapPoints={[PEEK, EXPANDED]}
      activeSnapPoint={snap}
      setActiveSnapPoint={setSnap}
      onOpenChange={(open) => !open && onSelect(null)}
    >
      <Drawer.Portal>
        <Drawer.Content
          // With the lists window open, Esc is for it: keep the card.
          onEscapeKeyDown={(e) => document.querySelector("dialog[open]") && e.preventDefault()}
          className="fixed inset-x-0 bottom-0 z-20 mx-auto flex h-dvh max-w-xl flex-col rounded-t-[1.75rem] border border-b-0 border-line bg-surface px-5 shadow-[0_-8px_28px_rgb(40_20_8/0.18)]"
        >
          <div className="mx-auto mt-3 h-1.5 w-11 shrink-0 rounded-full bg-line" />
          <div className="flex items-center justify-between gap-2 pt-2">
            <p className="truncate text-xs font-semibold tracking-[0.12em] text-muted uppercase">
              {place.neighborhood ?? "São Paulo"}
            </p>
            <div className="-mr-2 flex shrink-0 items-center gap-1.5">
              {step(-1, "Café anterior")}
              {step(1, "Próximo café")}
              <button
                type="button"
                className="icon-button border border-line bg-ink text-surface"
                aria-label="Fechar"
                onClick={() => onSelect(null)}
              >
                <CloseIcon />
              </button>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Drawer.Title className="mt-1 min-w-0 font-display text-[1.75rem] leading-[1.15] font-semibold text-balance">
              {place.brand}
              {place.unit && (
                <span className="block text-base font-normal text-muted italic">{place.unit}</span>
              )}
            </Drawer.Title>
            <CopyButton
              key={place.id}
              label="Copiar nome e endereço"
              text={[place.brand, place.neighborhood ?? place.unit, place.address]
                .filter(Boolean)
                .join("\n")}
            />
            <ShareButton
              key={`share-${place.id}`}
              path={`/?cafe=${place.slug}`}
              title={fullName(place)}
              label="Compartilhar este café"
            />
          </div>
          <Drawer.Description className="mt-2 text-[0.9375rem] text-muted">
            {place.address}
          </Drawer.Description>
          {/* The side padding leaves room for focus outlines, which a scrolling box would cut off. */}
          {/* The sheet is screen-tall and pushed down: the bottom padding keeps the end reachable. */}
          <div
            className={`no-scrollbar -mx-1.5 min-h-0 flex-1 px-1.5 pt-4 ${expanded ? "overflow-y-auto pb-[15dvh]" : ""}`}
            data-vaul-no-drag={expanded ? "" : undefined}
          >
            <div className="flex gap-2">
              <a
                className="button primary flex-1"
                href={mapsLink(place)}
                target="_blank"
                rel="noreferrer"
              >
                <PinIcon />
                Como chegar<span className="sr-only"> (abre no Google Maps)</span>
              </a>
              {place.instagram && (
                <a
                  className="button flex-1"
                  href={place.instagram}
                  target="_blank"
                  rel="noreferrer"
                >
                  <InstagramIcon />
                  Instagram
                </a>
              )}
            </div>
            {place.photo && (
              // Already sized and compressed on upload.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={place.photo}
                alt={`Fachada: ${fullName(place)}`}
                loading="lazy"
                className="mt-4 aspect-[4/3] w-full rounded-2xl object-cover"
              />
            )}
            {place.hot && <p className="badge hot mt-4">🔥 Em alta</p>}
            <PlaceLists key={place.id} place={place} places={places} />
            <p className="mt-4 text-sm font-semibold text-muted">
              {place.reviews === 0
                ? "Ainda sem avaliações"
                : `${place.reviews} ${place.reviews === 1 ? "avaliação" : "avaliações"}`}
            </p>
            {liked.length > 0 && (
              <ul aria-label="O que gostaram" className="mt-2 flex flex-wrap gap-2">
                {liked.map((t) => (
                  <li key={t.slug} className={place.badges.includes(t.slug) ? "badge" : "tally"}>
                    {t.label}
                    {place.likes[t.slug] ? ` · ${place.likes[t.slug]}` : ""}
                  </li>
                ))}
              </ul>
            )}
            {[...liked.map((t) => t.slug), ...place.improve].some((s) => DIETARY.includes(s)) && (
              <p className="mt-2 text-sm text-muted">
                Informações de visitantes. Se você tem alergia, confirme com o café.
              </p>
            )}
            {place.dishes.length > 0 && (
              <>
                <p className="mt-4 text-sm font-semibold">Especialidades daqui</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {place.dishes.map((slug) => (
                    <li key={slug} className="tally">
                      {dishes.find((d) => d.slug === slug)?.label} · {place.likes[slug]}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {!expanded && (
              <button
                type="button"
                className="button mt-4 w-full"
                onClick={() => setSnap(EXPANDED)}
              >
                Ver mais
              </button>
            )}
            {expanded && (
              <>
                {place.improve.length > 0 && (
                  <p className="mt-4 text-muted">
                    <strong className="text-ink">Pode melhorar:</strong>{" "}
                    {labels(place.improve).join(", ")}
                  </p>
                )}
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
                  <ReviewForm key={place.id} placeId={place.id} tags={tags} dishes={dishes} />
                ) : (
                  <p className="mt-6 border-t border-line pt-5">
                    <span className="mb-3 block font-display text-lg font-semibold">
                      Já tomou um café aqui?
                    </span>
                    <button
                      type="button"
                      className="button primary w-full"
                      onClick={() => setReviewing(place.id)}
                    >
                      <CupIcon />
                      Avaliar
                    </button>
                  </p>
                )}
              </>
            )}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
