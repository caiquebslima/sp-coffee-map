"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import { LocateButton } from "@/components/LocateButton";
import { cafeLayers, mapStyle } from "@/components/mapStyle";
import { SP_CENTER } from "@/lib/geo";
import type { Friend, Point } from "@/lib/meet";
import type { Place } from "@/lib/places";
import { type Theme, useTheme } from "@/lib/theme";

maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
const CENTER: [number, number] = [SP_CENTER.lng, SP_CENTER.lat];

const toGeoJson = (places: Place[]) => ({
  type: "FeatureCollection" as const,
  features: places.map((p) => ({
    type: "Feature" as const,
    geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] },
    properties: { slug: p.slug },
  })),
});

/** Centres the place in the strip of map between the top bar (with filters) and the sheet. */
function showSelected(map: maplibregl.Map, place: Place | null) {
  const source = map.getSource<maplibregl.GeoJSONSource>("selected");
  if (!source) return;
  source.setData(toGeoJson(place ? [place] : []));
  if (!place) return;
  const height = map.getContainer().clientHeight;
  const bar = document.querySelector<HTMLElement>("[data-map-top]")?.offsetHeight ?? 0;
  // Capped, so an open "Mais" list can't push the pin down behind the sheet (the lower half).
  const top = Math.min(bar, height * 0.35);
  map.easeTo({
    center: [place.lng, place.lat],
    zoom: Math.max(map.getZoom(), 14),
    offset: [0, (top - height / 2) / 2],
  });
}

/** A big labelled person for the friend, a dot for "me". The name is set as text, never as HTML. */
function personMarker(at: Point, label: string, kind: "friend" | "me") {
  const element = document.createElement("div");
  element.className = `person ${kind}`;
  const icon = document.createElement("span");
  icon.className = "person-icon";
  icon.setAttribute("aria-hidden", "true");
  const text = document.createElement("span");
  text.className = "person-label";
  text.textContent = label;
  element.append(icon, text);
  return new maplibregl.Marker({ element, anchor: "bottom" }).setLngLat([at.lng, at.lat]);
}

function repaint(map: maplibregl.Map, theme: Theme) {
  for (const layer of [...mapStyle(theme).layers, ...cafeLayers(theme)])
    for (const [property, value] of Object.entries(layer.paint ?? {}))
      // The names come from the layer itself, typed only as strings here.
      map.setPaintProperty(layer.id, property as Parameters<typeof map.setPaintProperty>[1], value);
}

export function CafeMap({
  places,
  selected,
  friend,
  me,
  onSelect,
  onFail,
}: {
  places: Place[];
  selected: Place | null;
  friend: Friend | null;
  me: Point | null;
  onSelect: (slug: string) => void;
  onFail: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const latest = useRef(places);
  const latestSelected = useRef(selected);
  const theme = useTheme();
  const latestTheme = useRef(theme);
  const [here, setHere] = useState<Point | null>(null);

  useEffect(() => {
    let m: maplibregl.Map;
    try {
      m = new maplibregl.Map({
        container: box.current!,
        style: mapStyle(latestTheme.current),
        attributionControl: { compact: true },
        center: CENTER,
        zoom: 12,
      });
    } catch {
      onFail(); // e.g. no WebGL
      return;
    }
    map.current = m;
    const giveUp = setTimeout(onFail, 10_000);
    // The style is bundled, so "the map works" means the tile server answered. A few slow tiles
    // must not count as a failed map.
    m.on("sourcedata", (e) => {
      if (e.sourceId === "openmaptiles" && e.sourceDataType === "metadata") clearTimeout(giveUp);
    });
    m.once("style.load", () => {
      // One clustered source: setData recounts the clusters after filtering.
      m.addSource("places", {
        type: "geojson",
        data: toGeoJson(latest.current),
        cluster: true,
        clusterRadius: 44,
      });
      // "selected" has its own source: the chosen café stays visible even inside a cluster.
      m.addSource("selected", { type: "geojson", data: toGeoJson([]) });
      for (const layer of cafeLayers(latestTheme.current)) m.addLayer(layer);
      repaint(m, latestTheme.current); // in case the theme changed while loading
      showSelected(m, latestSelected.current);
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

  // After the map effect above, so the map exists. Markers are plain HTML: no style load needed.
  useEffect(() => {
    const m = map.current;
    if (!m || !friend) return;
    const markers = [personMarker(friend, `${friend.name} está aqui`, "friend")];
    if (me) markers.push(personMarker(me, "Você", "me"));
    for (const marker of markers) marker.addTo(m);
    const bounds = new maplibregl.LngLatBounds([friend.lng, friend.lat], [friend.lng, friend.lat]);
    if (me) bounds.extend([me.lng, me.lat]);
    m.fitBounds(bounds, {
      maxZoom: 14,
      padding: { top: 220, bottom: 80, left: 60, right: 60 },
    });
    return () => markers.forEach((marker) => marker.remove());
  }, [friend, me]);

  // "Onde estou". The friend view draws its own "Você".
  useEffect(() => {
    const m = map.current;
    if (!m || !here) return;
    m.easeTo({ center: [here.lng, here.lat], zoom: Math.max(m.getZoom(), 15) });
    if (me) return;
    const marker = personMarker(here, "Você", "me").addTo(m);
    return () => void marker.remove();
  }, [here, me]);

  useEffect(() => {
    latestTheme.current = theme;
    if (map.current?.getLayer("selected")) repaint(map.current, theme);
  }, [theme]);

  useEffect(() => {
    latestSelected.current = selected;
    if (map.current) showSelected(map.current, selected);
  }, [selected]);

  return (
    <div className="relative h-full w-full">
      <div ref={box} className="h-full w-full" aria-label="Mapa dos cafés" />
      <LocateButton onLocate={setHere} />
    </div>
  );
}
