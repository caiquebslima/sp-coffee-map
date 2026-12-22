"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import type { Place } from "@/lib/places";

const STYLE = "https://tiles.openfreemap.org/styles/liberty";
maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
const CENTER: [number, number] = [-46.6611, -23.5614]; // Avenida Paulista

const toGeoJson = (places: Place[]) => ({
  type: "FeatureCollection" as const,
  features: places.map((p) => ({
    type: "Feature" as const,
    geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] },
    properties: { slug: p.slug },
  })),
});

export function CafeMap({
  places,
  onSelect,
  onFail,
}: {
  places: Place[];
  onSelect: (slug: string) => void;
  onFail: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const latest = useRef(places);

  useEffect(() => {
    let m: maplibregl.Map;
    try {
      m = new maplibregl.Map({ container: box.current!, style: STYLE, center: CENTER, zoom: 12 });
    } catch {
      onFail(); // e.g. no WebGL
      return;
    }
    map.current = m;
    const giveUp = setTimeout(onFail, 10_000);
    m.addControl(
      new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true } }),
      "top-right",
    );
    // style.load, not load: a few slow tiles must not count as a failed map.
    m.once("style.load", () => {
      clearTimeout(giveUp);
      // One clustered source: setData recounts the clusters after filtering.
      m.addSource("places", {
        type: "geojson",
        data: toGeoJson(latest.current),
        cluster: true,
        clusterRadius: 44,
      });
      m.addLayer({
        id: "clusters",
        type: "circle",
        source: "places",
        filter: ["has", "point_count"],
        paint: { "circle-color": "#8a4b23", "circle-radius": 20 },
      });
      m.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: "places",
        filter: ["has", "point_count"],
        layout: { "text-field": "{point_count_abbreviated}", "text-font": ["Noto Sans Bold"] },
        paint: { "text-color": "#fff" },
      });
      m.addLayer({
        id: "pins",
        type: "circle",
        source: "places",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": "#8a4b23",
          "circle-radius": 11,
          "circle-stroke-color": "#fff",
          "circle-stroke-width": 3,
        },
      });
      m.on("click", "pins", (e) => onSelect(e.features![0].properties.slug));
      m.on("click", "clusters", async (e) => {
        const feature = e.features![0];
        const source = m.getSource<maplibregl.GeoJSONSource>("places")!;
        const zoom = await source.getClusterExpansionZoom(feature.properties.cluster_id);
        const [lng, lat] = (feature.geometry as GeoJSON.Point).coordinates;
        m.easeTo({ center: [lng, lat], zoom });
      });
    });
    return () => {
      clearTimeout(giveUp);
      m.remove();
      map.current = null;
    };
  }, [onSelect, onFail]);

  useEffect(() => {
    latest.current = places;
    map.current?.getSource<maplibregl.GeoJSONSource>("places")?.setData(toGeoJson(places));
  }, [places]);

  return <div ref={box} className="h-full w-full" aria-label="Mapa dos cafés" />;
}
