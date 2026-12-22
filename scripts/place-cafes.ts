// Fills address, neighborhood and coordinates from data/cafe-locations.json, keyed by slug:
//   { "brim": { "coordenadas": "-23.5458, -46.6433" } }
// Only empty fields are filled; --overwrite replaces them. It never publishes (do that in /admin).
import "./env";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/db/types";
import { applyLocations } from "../src/lib/locations";
import { refreshSite } from "./refresh";

const db = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } },
);
const entries = JSON.parse(readFileSync("data/cafe-locations.json", "utf8"));
const { updated, problems } = await applyLocations(db, entries, process.argv.includes("--overwrite"));
console.log(`${updated.length} atualizados.`);
for (const p of problems) console.log(p);
await refreshSite();
