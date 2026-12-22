// "Quero ir", the visitor's own lists and "Já fui". Kept on the device only: there are no accounts.
export const WANT = "Quero ir";
export const VISITED = "Já fui";

export type Lists = { lists: { name: string; places: string[] }[]; visited: string[] };

const EMPTY: Lists = { lists: [{ name: WANT, places: [] }], visited: [] };

const strings = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((s) => typeof s === "string");

export function parseLists(raw: string | null): Lists {
  try {
    const d = JSON.parse(raw ?? "") as Lists;
    if (
      !strings(d.visited) ||
      !d.lists.every((l) => typeof l.name === "string" && strings(l.places))
    )
      return EMPTY;
    return d.lists.some((l) => l.name === WANT) ? d : { ...d, lists: [...EMPTY.lists, ...d.lists] };
  } catch {
    return EMPTY;
  }
}

const toggle = (all: string[], x: string) =>
  all.includes(x) ? all.filter((a) => a !== x) : [...all, x];

export const toggleIn = (d: Lists, name: string, slug: string): Lists => ({
  ...d,
  lists: d.lists.map((l) => (l.name === name ? { name, places: toggle(l.places, slug) } : l)),
});

export const toggleVisited = (d: Lists, slug: string): Lists => ({
  ...d,
  visited: toggle(d.visited, slug),
});

export function addList(d: Lists, input: string): Lists {
  const name = input.trim().slice(0, 30);
  const taken = [VISITED, ...d.lists.map((l) => l.name)].some(
    (n) => n.toLowerCase() === name.toLowerCase(),
  );
  return !name || taken ? d : { ...d, lists: [...d.lists, { name, places: [] }] };
}

export const removeList = (d: Lists, name: string): Lists =>
  name === WANT ? d : { ...d, lists: d.lists.filter((l) => l.name !== name) };
