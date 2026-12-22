// Loads data/cafes-seed.csv. Safe to rerun: only new cafés are added.
import "./env";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { parse } from "csv-parse/sync";
import type { Database } from "../src/lib/db/types";
import { importPlaces, type CsvRow } from "../src/lib/import";
import { refreshSite } from "./refresh";

const db = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } },
);
const csv: CsvRow[] = parse(readFileSync("data/cafes-seed.csv", "utf8"), { columns: true });
const added = await importPlaces(db, csv);
console.log(`${added.length} cafés novos.`);
for (const p of added.filter((p) => p.status === "draft")) {
  const missing = [!p.address && "endereço", (p.lat === null || p.lng === null) && "coordenadas"];
  console.log(`rascunho: ${p.slug} (falta: ${missing.filter(Boolean).join(", ")})`);
}
await refreshSite();
