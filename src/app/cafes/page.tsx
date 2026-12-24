import type { Metadata } from "next";
import Link from "next/link";
import { getMapData } from "@/lib/places";
import { fullName } from "@/lib/site";

export const metadata: Metadata = {
  title: "Cafés em São Paulo por bairro | Bora um Café?",
  description: "Lista dos cafés de São Paulo no Bora um Café?, por bairro, com endereço.",
  alternates: { canonical: "/cafes" },
};

/** Every café with a link, by neighbourhood. */
export default async function Cafes() {
  const { places } = await getMapData();
  const groups = Object.entries(Object.groupBy(places, (p) => p.neighborhood ?? "Outros")).sort(
    ([a], [b]) => a.localeCompare(b, "pt-BR"),
  );
  return (
    <main className="mx-auto max-w-prose px-5 py-6 leading-relaxed">
      <p>
        <Link href="/" className="button">
          ← Voltar ao mapa
        </Link>
      </p>
      <h1>Cafés em São Paulo</h1>
      {groups.map(([neighborhood, cafes]) => (
        <section key={neighborhood}>
          <h2>{neighborhood}</h2>
          <ul>
            {cafes!.map((p) => (
              <li key={p.id} className="mb-2">
                <Link href={`/cafe/${p.slug}`} className="font-semibold underline">
                  {fullName(p)}
                </Link>
                <span className="block text-sm text-muted">{p.address}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
