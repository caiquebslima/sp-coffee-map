"use client";

import { useSyncExternalStore } from "react";
import { type Lists, parseLists } from "@/lib/lists";

const KEY = "lists";
const listeners = new Set<() => void>();
/** What the page holds; also the only copy when storage is blocked. */
let current: Lists | null = null;

function read(): Lists {
  if (!current) {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(KEY);
    } catch {
      // Storage blocked: lists last until the page is reloaded.
    }
    current = parseLists(raw);
  }
  return current;
}

const notify = () => listeners.forEach((l) => l());

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Changes made in another tab.
  const other = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    current = null;
    onChange();
  };
  window.addEventListener("storage", other);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", other);
  };
}

const SERVER = parseLists(null);

export function useLists(): [Lists, (change: (d: Lists) => Lists) => void] {
  const lists = useSyncExternalStore(subscribe, read, () => SERVER);
  const update = (change: (d: Lists) => Lists) => {
    current = change(read());
    try {
      localStorage.setItem(KEY, JSON.stringify(current));
    } catch {
      // Same as above.
    }
    notify();
  };
  return [lists, update];
}
