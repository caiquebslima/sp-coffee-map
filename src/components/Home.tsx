"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FilterChips } from "@/components/FilterChips";
import { FriendBanner } from "@/components/FriendBanner";
import { FriendShare } from "@/components/FriendShare";
import {
  BookmarkIcon,
  CloseIcon,
  CupIcon,
  PlusIcon,
  SearchIcon,
  PeopleIcon,
} from "@/components/icons";
import { ListsMenu } from "@/components/ListsMenu";
import { PlaceSheet } from "@/components/PlaceSheet";
import { SearchPlaces } from "@/components/SearchPlaces";
import { SuggestPlace } from "@/components/SuggestPlace";
import { ThemeToggle } from "@/components/ThemeToggle";
import { filterPlaces } from "@/lib/filter";
import { VISITED } from "@/lib/lists";
import { type Friend, parseFriend, type Point } from "@/lib/meet";
import type { Place, Tag } from "@/lib/places";
import { useLists } from "@/lib/use-lists";
import { locate } from "@/lib/locate";
import { track } from "@/lib/track";

// The map library is large: it loads after the first page.
const CafeMap = dynamic(() => import("@/components/CafeMap").then((m) => m.CafeMap), {
  ssr: false,
});

export function Home({ places, tags, dishes }: { places: Place[]; tags: Tag[]; dishes: Tag[] }) {
  const slug = useSearchParams().get("cafe");
  const [chips, setChips] = useState<string[]>([]);
  const [mapFailed, setMapFailed] = useState(false);
  const [lists] = useLists();
  const [list, setList] = useState<string | null>(null);
  const [panel, setPanel] = useState<"lists" | "friend" | "suggest" | "search" | null>(null);
  const [friend, setFriend] = useState<Friend | null>(null);
  const [me, setMe] = useState<Point | null>(null);
  // The list the map was showing can be deleted, here or in another tab.
  if (list && list !== VISITED && !lists.lists.some((l) => l.name === list)) setList(null);
  const visible = useMemo(() => {
    const saved =
      list === VISITED ? lists.visited : lists.lists.find((l) => l.name === list)?.places;
    const base = saved ? places.filter((p) => saved.includes(p.slug)) : places;
    return filterPlaces(base, chips);
  }, [places, chips, lists, list]);

  // Read once on opening, only if already allowed (never a prompt out of nowhere), and kept for the
  // dot, the locate button and the friend suggestions. In memory only.
  useEffect(() => {
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then(async ({ state }) => {
        if (state === "granted") setMe(await locate());
      })
      .catch(() => {});
  }, []);

  // A friend's link: their spot is after the "#".
  useEffect(() => {
    const read = () => {
      setFriend(parseFriend(window.location.hash));
    };
    const id = requestAnimationFrame(read);
    window.addEventListener("hashchange", read);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("hashchange", read);
    };
  }, []);
  const selected = places.find((p) => p.slug === slug) ?? null;

  // However it was opened: a pin, a link, the list or the arrows.
  const opened = selected?.slug;
  useEffect(() => {
    if (opened) track("cafe_opened", { cafe: opened });
  }, [opened]);

  // vaul doesn't open a drawer that is already open on the first render (a shared ?cafe= link).
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setPainted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // The history API keeps the address shareable without reloading the map. Walking from café to café
  // replaces the entry, so "back" closes the sheet instead of retracing every step.
  const select = useCallback((next: string | null) => {
    const open = new URLSearchParams(window.location.search).has("cafe");
    const url = (next ? `/?cafe=${next}` : "/") + window.location.hash;
    window.history[next && open ? "replaceState" : "pushState"](null, "", url);
  }, []);
  const fail = useCallback(() => setMapFailed(true), []);

  return (
    <main className="relative h-dvh overflow-hidden">
      {/* Over the map; only the header and chips catch taps. */}
      <div
        data-map-top
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]"
      >
        <header className="pointer-events-auto w-full max-w-xl rounded-[1.75rem] border border-line bg-surface p-1 shadow-[var(--shadow)]">
          <div className="flex items-center justify-between pl-3">
            <h1 className="m-0 flex min-w-0 items-center gap-2 text-lg whitespace-nowrap">
              <span className="text-accent">
                <CupIcon size={24} />
              </span>
              Bora um Café?
              <span className="sr-only"> Mapa dos cafés de São Paulo</span>
            </h1>
            {/* Four buttons share the bar with the title: a little narrower so both fit a phone. */}
            <div className="flex shrink-0 [&>button]:!w-10">
              <button
                type="button"
                className="icon-button"
                aria-label="Sugerir um café"
                aria-expanded={panel === "suggest"}
                onClick={() => setPanel(panel === "suggest" ? null : "suggest")}
              >
                <PlusIcon />
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label="Chamar amigo"
                aria-expanded={panel === "friend"}
                onClick={() => setPanel(panel === "friend" ? null : "friend")}
              >
                <PeopleIcon />
              </button>
              <button
                type="button"
                className="icon-button"
                aria-label="Minhas listas"
                aria-expanded={panel === "lists"}
                onClick={() => setPanel(panel === "lists" ? null : "lists")}
              >
                <BookmarkIcon />
              </button>
              <ThemeToggle />
            </div>
          </div>
        </header>
        {panel === null && (
          <FilterChips
            tags={tags}
            selected={chips}
            onChange={setChips}
            overCard={Boolean(selected)}
          >
            <button
              type="button"
              className="icon-button pointer-events-auto border border-line bg-surface shadow-[var(--shadow)]"
              aria-label="Buscar café ou especialidade"
              onClick={() => setPanel("search")}
            >
              <SearchIcon />
            </button>
          </FilterChips>
        )}
        {panel === "search" && (
          <SearchPlaces
            places={places}
            dishes={dishes}
            onClose={() => setPanel(null)}
            onSelect={(slug) => {
              setPanel(null);
              // A searched café must show even if the filters or a list would hide it.
              if (!visible.some((p) => p.slug === slug)) {
                setChips([]);
                setList(null);
              }
              select(slug);
            }}
          />
        )}
        {panel === "friend" && <FriendShare />}
        {panel === "suggest" && (
          <SuggestPlace
            places={places}
            tags={tags}
            dishes={dishes}
            onSelect={(slug) => {
              setPanel(null);
              select(slug);
            }}
          />
        )}
        {panel === "lists" && (
          <ListsMenu
            onPick={(name) => {
              setList(name);
              setPanel(null);
              select(null);
            }}
          />
        )}
        {panel === null && (
          <>
            {list && (
              <div className="w-full max-w-xl">
                <button
                  type="button"
                  className="chip pointer-events-auto shadow-[var(--shadow)]"
                  aria-pressed
                  aria-label={`Parar de mostrar a lista ${list}`}
                  onClick={() => setList(null)}
                >
                  {list} <CloseIcon size={16} />
                </button>
              </div>
            )}
            {visible.length === 0 && (chips.length > 0 || list) && (
              <div
                role="status"
                className="pointer-events-auto w-full max-w-xl rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow)]"
              >
                <p>
                  {chips.length > 0
                    ? "Nenhum café corresponde a todos esses filtros."
                    : "Essa lista ainda não tem cafés. Abra um café no mapa para adicionar."}
                </p>
              </div>
            )}
            {friend && !selected && (
              <FriendBanner
                friend={friend}
                me={me}
                places={visible}
                onMe={setMe}
                onSelect={select}
                onDismiss={() => {
                  setFriend(null);
                  window.history.replaceState(null, "", window.location.pathname);
                }}
              />
            )}
          </>
        )}
      </div>
      {mapFailed ? (
        <div className="h-full overflow-auto px-4 pt-36 pb-16">
          <p className="mb-3 text-muted">O mapa não carregou. Aqui está a lista:</p>
          <ul className="flex flex-col gap-2">
            {visible.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className="w-full rounded-2xl border border-line bg-surface p-3 text-left"
                  onClick={() => select(p.slug)}
                >
                  <span className="block font-display text-lg font-semibold">
                    {p.brand}
                    {p.unit ? ` · ${p.unit}` : ""}
                  </span>
                  <span className="text-sm text-muted">{p.address}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <CafeMap
          places={visible}
          selected={selected}
          friend={friend}
          me={me}
          onMe={setMe}
          onSelect={select}
          onFail={fail}
        />
      )}
      <nav className="absolute bottom-[max(0.5rem,env(safe-area-inset-bottom))] left-3 z-10 flex gap-2">
        {[
          ["/cafes", "Todos os cafés"],
          ["/privacidade", "Privacidade"],
        ].map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className="inline-flex min-h-9 items-center rounded-full border border-line bg-surface px-3 text-sm text-muted no-underline"
          >
            {label}
          </Link>
        ))}
      </nav>
      {painted && (
        <PlaceSheet
          place={selected}
          places={places}
          visible={visible}
          tags={tags}
          dishes={dishes}
          onSelect={select}
        />
      )}
    </main>
  );
}
