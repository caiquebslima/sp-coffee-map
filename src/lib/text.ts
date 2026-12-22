export function slugify(text: string): string {
  return text
    .replace(/ø/gi, "o") // doesn't decompose under NFKD
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** A slug not in `taken`. Set once when a place is created and never changed: shared links depend on it. */
export function uniqueSlug(text: string, taken: Set<string>): string {
  const base = slugify(text) || "cafe";
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}
