"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CloseIcon, DownIcon, TrashIcon } from "@/components/icons";
import {
  addList,
  addTo,
  findList,
  isReserved,
  listName,
  removeList,
  toggleIn,
  VISITED,
  WANT,
} from "@/lib/lists";
import type { Place } from "@/lib/places";
import { useLists } from "@/lib/use-lists";

const fullName = (p: Place) => (p.unit ? `${p.brand} · ${p.unit}` : p.brand);

/** "Apagar? Sim / Não", in place: no second window on top of another. */
export function ConfirmDelete({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  return (
    <span role="group" aria-label="Apagar a lista?" className="flex items-center gap-2">
      <span className="text-sm font-semibold">Apagar?</span>
      <button type="button" className="button" onClick={onYes}>
        Sim
      </button>
      <button type="button" className="button" autoFocus onClick={onNo}>
        Não
      </button>
    </span>
  );
}

/** Puts one café on lists, and manages what is on them. Saves on every tap. */
export function ListsDialog({
  place,
  places,
  onClose,
}: {
  place: Place;
  places: Place[];
  onClose: () => void;
}) {
  const [data, update] = useLists();
  const [expanded, setExpanded] = useState<string[]>([]);
  const [asking, setAsking] = useState<string | null>(null);
  const [removed, setRemoved] = useState<{ list: string; slug: string; name: string } | null>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const id = useId();

  useEffect(() => {
    const el = dialog.current!;
    if (!el.open) el.showModal();
    // iOS lays the keyboard over the page: lift the window above it.
    const view = window.visualViewport;
    const fit = () => {
      const hidden = window.innerHeight - view!.height - view!.offsetTop;
      el.style.marginBottom = hidden > 1 ? `${hidden}px` : "";
      el.style.maxHeight = hidden > 1 ? `${view!.height - 12}px` : "";
    };
    view?.addEventListener("resize", fit);
    view?.addEventListener("scroll", fit);
    return () => {
      view?.removeEventListener("resize", fit);
      view?.removeEventListener("scroll", fit);
    };
  }, []);

  const close = () => dialog.current?.close();
  // Gone when its list is deleted (here or in another tab) or the café is put back.
  const undo = removed && data.lists.find((l) => l.name === removed.list);
  const taken = findList(data, name);

  function create() {
    const label = listName(name);
    if (!label) return;
    if (isReserved(label)) return setMessage(`“${VISITED}” é um nome reservado.`);
    const target = taken?.name ?? label;
    setMessage(
      taken?.places.includes(place.slug) ? `Já está em ${target}.` : `Adicionado a ${target}.`,
    );
    update((d) => addTo(addList(d, label), target, place.slug));
    setName("");
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      // The café card under it can be dragged; this window must not move it.
      data-vaul-no-drag
      className="m-auto mb-0 max-h-[85dvh] w-full max-w-xl flex-col rounded-t-[1.75rem] border border-line bg-surface p-0 text-ink backdrop:bg-black/45 open:flex sm:mb-auto sm:rounded-[1.75rem]"
      onClose={onClose}
      // The card's drawer takes Esc before the browser can close this window.
      onKeyDown={(e) => e.key === "Escape" && close()}
      // A tap on the dimmed page, not a drag that happens to end there.
      onPointerDown={(e) => (pressedOutside.current = e.target === e.currentTarget)}
      onClick={(e) => pressedOutside.current && e.target === e.currentTarget && close()}
    >
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-line py-3 pr-3 pl-5">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="m-0">
            Salvar em lista
          </h2>
          <p className="truncate text-sm text-muted">
            {[place.brand, place.neighborhood ?? place.unit].filter(Boolean).join(" · ")}
          </p>
        </div>
        <button type="button" className="icon-button" aria-label="Fechar" onClick={close}>
          <CloseIcon />
        </button>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto px-5 py-2">
        {data.lists.map((l) => {
          // A café that left the catalogue is neither counted nor shown.
          const saved = places.filter((p) => l.places.includes(p.slug));
          const open = expanded.includes(l.name);
          return (
            <li key={l.name}>
              <div className="flex items-center gap-2">
                <label className="flex min-h-11 min-w-0 flex-1 items-center gap-3 font-semibold">
                  <input
                    type="checkbox"
                    className="size-5 shrink-0 accent-[var(--accent)]"
                    checked={l.places.includes(place.slug)}
                    onChange={() => update((d) => toggleIn(d, l.name, place.slug))}
                  />
                  <span className="truncate">{l.name}</span>
                </label>
                <button
                  type="button"
                  className="flex min-h-11 shrink-0 items-center gap-1 text-sm text-muted"
                  aria-expanded={open}
                  aria-label={`Ver os cafés de ${l.name} (${saved.length})`}
                  onClick={() => {
                    setAsking(null);
                    setExpanded(
                      open ? expanded.filter((n) => n !== l.name) : [...expanded, l.name],
                    );
                  }}
                >
                  {saved.length} {saved.length === 1 ? "café" : "cafés"}
                  <span className={open ? "rotate-180" : ""}>
                    <DownIcon size={16} />
                  </span>
                </button>
              </div>
              {open && (
                <div className="pb-2 pl-8">
                  {saved.length === 0 && (
                    <p className="text-sm text-muted">Nenhum café nesta lista ainda.</p>
                  )}
                  <ul>
                    {saved.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-sm">{fullName(p)}</span>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Tirar ${fullName(p)} de ${l.name}`}
                          onClick={() => {
                            update((d) => toggleIn(d, l.name, p.slug));
                            setRemoved({ list: l.name, slug: p.slug, name: fullName(p) });
                          }}
                        >
                          <TrashIcon size={18} />
                        </button>
                      </li>
                    ))}
                  </ul>
                  {l.name !== WANT &&
                    (asking === l.name ? (
                      <ConfirmDelete
                        onNo={() => setAsking(null)}
                        onYes={() => update((d) => removeList(d, l.name))}
                      />
                    ) : (
                      <button
                        type="button"
                        className="min-h-11 text-sm text-[var(--bad)] underline"
                        onClick={() => setAsking(l.name)}
                      >
                        Apagar lista
                      </button>
                    ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="shrink-0 border-t border-line px-5 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div aria-live="polite">
          {removed && undo && !undo.places.includes(removed.slug) && (
            <div className="flex items-center justify-between gap-2 pt-2 text-sm">
              <span className="min-w-0 truncate">
                {removed.name} saiu de {removed.list}.
              </span>
              <button
                type="button"
                className="button"
                onClick={() => {
                  update((d) => addTo(d, removed.list, removed.slug));
                  setRemoved(null);
                }}
              >
                Desfazer
              </button>
            </div>
          )}
        </div>
        <form
          className="field mb-0"
          onSubmit={(e) => {
            e.preventDefault();
            create();
          }}
        >
          <label htmlFor={`${id}-name`}>Nova lista</label>
          <span className="flex gap-2">
            <input
              id={`${id}-name`}
              className="min-w-0 flex-1"
              placeholder="Ex.: Favoritos"
              maxLength={30}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setMessage("");
              }}
            />
            <button type="submit" className="button" disabled={!name.trim()}>
              Criar
            </button>
          </span>
        </form>
        <p role="status" className="mt-1 text-sm empty:hidden">
          {message}
        </p>
      </div>
    </dialog>
  );
}
