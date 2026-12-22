import type { Tag } from "@/lib/places";

export function FilterChips({
  tags,
  selected,
  onChange,
}: {
  tags: Tag[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div role="group" aria-label="Filtros" className="flex shrink-0 gap-2 overflow-x-auto p-2">
      {tags.map((t) => {
        const on = selected.includes(t.slug);
        return (
          <button
            key={t.slug}
            type="button"
            className="chip"
            aria-pressed={on}
            onClick={() =>
              onChange(on ? selected.filter((s) => s !== t.slug) : [...selected, t.slug])
            }
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
