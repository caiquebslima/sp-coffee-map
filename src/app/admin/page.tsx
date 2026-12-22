import Link from "next/link";
import { PhotoForm } from "@/components/admin/PhotoForm";
import { PlaceForm } from "@/components/admin/PlaceForm";
import { requireAdmin } from "@/lib/auth/admin";
import { fetchAll } from "@/lib/paging";
import { photoUrl } from "@/lib/photo-store";
import { createServerClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/text";
import { decideDish, decidePhoto, deleteReview, discardSuggestion, signOut } from "./actions";

const STATUS = { draft: "Rascunho", published: "Publicado", closed: "Fechado" } as const;
// Alert, success and fail colours; the word is always there too.
const TONE = { draft: "warn", published: "good", closed: "bad" } as const;

const StatusBadge = ({ status }: { status: keyof typeof STATUS }) => (
  <span className={`badge status ${TONE[status]}`}>{STATUS[status]}</span>
);

export default async function Admin({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const params = await searchParams;
  const one = (name: string) => (typeof params[name] === "string" ? params[name] : "");
  const [q, editing, reviewsOf] = [one("q"), one("editar"), one("avaliacoes")];
  const db = await createServerClient();

  const rows = await fetchAll((a, b) =>
    db.from("places").select("*, brands(name, franchise)").order("id").range(a, b),
  );
  // The generated types say `string`; a database check allows only these three.
  const places = rows.map((p) => ({ ...p, status: p.status as keyof typeof STATUS }));
  const order = { draft: 0, published: 1, closed: 2 };
  places.sort(
    (a, b) =>
      order[a.status] - order[b.status] || a.brands!.name.localeCompare(b.brands!.name, "pt-BR"),
  );
  const name = (p: (typeof places)[number]) => `${p.brands!.name}${p.unit ? ` · ${p.unit}` : ""}`;
  const noPin = (p: (typeof places)[number]) => p.lat === null || p.lng === null;
  const term = slugify(q);
  const listed = places.filter((p) =>
    term === "sem-coordenadas"
      ? noPin(p)
      : slugify(`${name(p)} ${p.address ?? ""} ${p.slug}`).includes(term),
  );
  const offMap = places.filter((p) => noPin(p) && p.status !== "closed");

  const row = (p: (typeof places)[number]) => (
    <li key={p.id}>
      <Link
        href={`/admin?editar=${p.id}`}
        className={`verdict ${TONE[p.status]} row flex items-center justify-between gap-2 no-underline`}
      >
        <span className="min-w-0">
          <span className="block font-semibold text-ink">{name(p)}</span>
          <span className="block text-sm break-words text-muted">
            {p.slug}
            {noPin(p) ? " · sem coordenadas" : ""}
          </span>
        </span>
        <StatusBadge status={p.status} />
      </Link>
    </li>
  );

  if (editing) {
    const place = places.find((p) => p.id === editing);
    const [tags, chosen] = await Promise.all([
      db.from("tags").select("id, label").eq("active", true).neq("kind", "prato").order("position"),
      place
        ? db.from("place_tags").select("tag_id").eq("place_id", place.id)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (tags.error || chosen.error) throw new Error("Não deu para ler os destaques.");
    const on = new Set(chosen.data.map((t) => t.tag_id));
    const photo = place
      ? (
          await db
            .from("place_photos")
            .select("id, path")
            .eq("place_id", place.id)
            .eq("approved", true)
            .maybeSingle()
        ).data
      : null;
    // A new café opened from a suggestion starts with its name and address.
    const suggestion = one("sugestao")
      ? (
          await db
            .from("place_suggestions")
            .select("*")
            .eq("id", Number(one("sugestao")))
            .single()
        ).data
      : null;
    const field = (
      label: string,
      input: string,
      value: string | null | undefined,
      hint?: string,
    ) => (
      <label className="field">
        {label}
        <input name={input} defaultValue={value ?? ""} placeholder={hint} />
      </label>
    );
    return (
      <>
        <Link href="/admin">Voltar</Link>
        <h1>{place ? name(place) : "Novo café"}</h1>
        {place && <StatusBadge status={place.status} />}
        {place && <p className="text-sm">Endereço no site: ?cafe={place.slug}</p>}
        <PlaceForm>
          <input type="hidden" name="id" value={place?.id ?? ""} />
          <input type="hidden" name="suggestion" value={suggestion?.id ?? ""} />
          <label className="field">
            Marca (escolha uma ou escreva uma nova)
            <input
              name="brand"
              required
              list="brands"
              defaultValue={place?.brands!.name ?? suggestion?.name}
            />
          </label>
          <datalist id="brands">
            {[...new Set(places.map((p) => p.brands!.name))].sort().map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              name="franchise"
              defaultChecked={place?.brands!.franchise ?? false}
            />
            Franquia (vale para a marca toda)
          </label>
          {field("Unidade", "unit", place?.unit)}
          {field("Endereço", "address", place?.address ?? suggestion?.address)}
          {field("Bairro", "neighborhood", place?.neighborhood)}
          {field(
            "Coordenadas (botão direito no Google Maps e clique nos números)",
            "coordinates",
            place && !noPin(place) ? `${place.lat}, ${place.lng}` : "",
            "-23.5580, -46.6868",
          )}
          {field("Instagram", "instagram", place?.instagram, "https://www.instagram.com/…")}
          {field("Link do Google Maps (opcional)", "maps_url", place?.maps_url)}
          <p className="text-sm text-muted">
            Um rascunho com endereço é publicado sozinho quando recebe as coordenadas.
          </p>
          <label className="field">
            Situação
            <select name="status" defaultValue={place?.status ?? "draft"}>
              {Object.entries(STATUS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="mb-4">
            <legend className="mb-2 font-bold">Destaques</legend>
            <div className="flex flex-wrap gap-2">
              {tags.data.map((t) => (
                <label key={t.id} className="chip">
                  <input
                    type="checkbox"
                    name="tags"
                    value={t.id}
                    defaultChecked={on.has(t.id)}
                    className="sr-only"
                  />
                  {t.label}
                </label>
              ))}
            </div>
          </fieldset>
        </PlaceForm>
        {place && (
          <>
            <h2>Foto</h2>
            {photo && (
              <form action={decidePhoto}>
                <input type="hidden" name="id" value={photo.id} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl(photo.path)} alt="" className="mb-2 w-full rounded-2xl" />
                <button type="submit" className="button">
                  Remover foto
                </button>
              </form>
            )}
            <PhotoForm key={place.id} placeId={place.id} />
          </>
        )}
      </>
    );
  }

  let query = db
    .from("reviews")
    .select("id, created_at, place_id, review_tags(kind, tags(label))")
    .order("created_at", { ascending: false })
    .limit(50);
  if (reviewsOf) query = query.eq("place_id", reviewsOf);
  const reviews = await query;
  if (reviews.error) throw new Error(reviews.error.message);
  const byId = new Map(places.map((p) => [p.id, p]));
  const pending = await db
    .from("tags")
    .select("id, label, review_tags(reviews(place_id))")
    .eq("kind", "prato")
    .eq("active", false)
    .eq("rejected", false)
    .order("id");
  if (pending.error) throw new Error(pending.error.message);
  const suggested = await db.from("place_suggestions").select("*").order("id");
  if (suggested.error) throw new Error(suggested.error.message);
  const photos = await db
    .from("place_photos")
    .select("id, path, place_id")
    .eq("approved", false)
    .order("id");
  if (photos.error) throw new Error(photos.error.message);
  const date = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  });

  return (
    <>
      <div className="flex items-center justify-between">
        <h1>Painel</h1>
        <form action={signOut}>
          <button type="submit" className="button">
            Sair
          </button>
        </form>
      </div>
      {params.salvo && <p role="status">Salvo.</p>}
      {params.apagada && <p role="status">Avaliação apagada.</p>}
      <p>
        <Link href="/admin?editar=novo" className="button primary">
          Novo café
        </Link>
      </p>

      {suggested.data.length > 0 && (
        <>
          <h2>Cafés sugeridos ({suggested.data.length})</h2>
          <ul>
            {suggested.data.map((s) => (
              <li key={s.id} className="py-2">
                <strong>{s.name}</strong>
                <br />
                <span className="text-sm">{s.address}</span>
                <span className="mt-1 flex gap-2">
                  <Link href={`/admin?editar=novo&sugestao=${s.id}`} className="button primary">
                    Criar café
                  </Link>
                  <form action={discardSuggestion}>
                    <input type="hidden" name="id" value={s.id} />
                    <button type="submit" className="button">
                      Descartar
                    </button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {photos.data.length > 0 && (
        <>
          <h2>Fotos para aprovar ({photos.data.length})</h2>
          <ul>
            {photos.data.map((p) => (
              <li key={p.id} className="py-2">
                <strong>{name(byId.get(p.place_id)!)}</strong>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl(p.path)} alt="" className="my-2 w-full rounded-2xl" />
                <form action={decidePhoto} className="flex gap-2">
                  <input type="hidden" name="id" value={p.id} />
                  <button type="submit" name="decision" value="approve" className="button primary">
                    Aprovar
                  </button>
                  <button type="submit" name="decision" value="reject" className="button">
                    Rejeitar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </>
      )}
      {params.nome && <p role="alert">Nome inválido: use só palavras, até 40 letras.</p>}
      {pending.data.length > 0 && (
        <>
          <h2>Especialidades para aprovar ({pending.data.length})</h2>
          <ul>
            {pending.data.map((t) => (
              <li key={t.id}>
                <form action={decideDish} className="field">
                  <span className="text-sm">
                    Em:{" "}
                    {[...new Set(t.review_tags.map((r) => r.reviews!.place_id))]
                      .map((id) => name(byId.get(id)!))
                      .join(", ") || "nenhum café (avaliação apagada)"}
                  </span>
                  <input type="hidden" name="id" value={t.id} />
                  <input name="label" defaultValue={t.label} maxLength={40} aria-label="Nome" />
                  <span className="flex gap-2">
                    <button
                      type="submit"
                      name="decision"
                      value="approve"
                      className="button primary"
                    >
                      Aprovar
                    </button>
                    <button type="submit" name="decision" value="reject" className="button">
                      Rejeitar
                    </button>
                  </span>
                </form>
              </li>
            ))}
          </ul>
        </>
      )}

      {offMap.length > 0 && !q && (
        <details>
          <summary className="min-h-11 py-2 font-bold">Sem coordenadas ({offMap.length})</summary>
          <ul>{offMap.map(row)}</ul>
        </details>
      )}

      <h2>Avaliações (últimas 50)</h2>
      <form className="flex gap-2">
        <select name="avaliacoes" defaultValue={reviewsOf} aria-label="Café" className="button">
          <option value="">Todos os cafés</option>
          {places.map((p) => (
            <option key={p.id} value={p.id}>
              {name(p)}
            </option>
          ))}
        </select>
        <button type="submit" className="button">
          Filtrar
        </button>
      </form>
      <ul>
        {reviews.data.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-2 py-2">
            <span>
              {name(byId.get(r.place_id)!)} · {date.format(new Date(r.created_at))}
              <br />
              <span className="text-sm">
                {r.review_tags
                  .map((t) => `${t.kind === "liked" ? "+" : "−"} ${t.tags!.label}`)
                  .join(", ")}
              </span>
            </span>
            <form action={deleteReview}>
              <input type="hidden" name="id" value={r.id} />
              <button type="submit" className="button">
                Apagar
              </button>
            </form>
          </li>
        ))}
      </ul>

      <h2>Cafés ({listed.length})</h2>
      <form className="field">
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar (ou “sem coordenadas”)"
          aria-label="Buscar"
        />
      </form>
      <ul>{listed.map(row)}</ul>
    </>
  );
}
