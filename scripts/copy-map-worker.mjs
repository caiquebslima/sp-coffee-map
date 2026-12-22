// MapLibre runs part of its work in a separate script it can't locate once bundled: serve it from public/.
import { cpSync } from "node:fs";

cpSync(
  "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs",
  "public/maplibre/maplibre-gl-worker.mjs",
);
