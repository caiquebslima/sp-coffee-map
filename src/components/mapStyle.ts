// A plain one-tone basemap over OpenFreeMap's OpenMapTiles data: water, parks, streets and a few
// names. No buildings or points of interest, so the cafés stand out. A theme change only repaints.
import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import type { Theme } from "@/lib/theme";

const COLOURS = {
  light: {
    land: "#fdfcfa",
    park: "#f1f1ec",
    water: "#e2e5e6",
    street: "#eeebe6",
    avenue: "#e2ddd5",
    label: "#857a70",
    pin: "#9a471d",
    pinInk: "#fff8f0",
  },
  dark: {
    land: "#1a1410",
    park: "#1d1a13",
    water: "#0f1214",
    street: "#2a211b",
    avenue: "#382c23",
    label: "#9d8c7d",
    pin: "#e8a46a",
    pinInk: "#2a1608",
  },
};
const width = (at12: number, at17: number) =>
  ["interpolate", ["exponential", 1.5], ["zoom"], 12, at12, 17, at17] as [
    "interpolate",
    ["exponential", number],
    ["zoom"],
    number,
    number,
    number,
    number,
  ];
const MAJOR = ["motorway", "trunk", "primary", "secondary", "tertiary"];

export function mapStyle(theme: Theme): StyleSpecification {
  const c = COLOURS[theme];
  const label = {
    paint: { "text-color": c.label, "text-halo-color": c.land, "text-halo-width": 1.5 },
  } as const;
  return {
    version: 8,
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: { openmaptiles: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
    layers: [
      {
        id: "background",
        type: "background",
        paint: { "background-color": c.land },
      },
      {
        id: "park",
        type: "fill",
        source: "openmaptiles",
        "source-layer": "park",
        paint: { "fill-color": c.park },
      },
      {
        id: "water",
        type: "fill",
        source: "openmaptiles",
        "source-layer": "water",
        paint: { "fill-color": c.water },
      },
      {
        id: "streets",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        filter: ["match", ["get", "class"], ["minor", "service"], true, false],
        minzoom: 12,
        paint: { "line-color": c.street, "line-width": width(0.5, 6) },
      },
      {
        id: "avenues",
        type: "line",
        source: "openmaptiles",
        "source-layer": "transportation",
        filter: ["match", ["get", "class"], MAJOR, true, false],
        paint: { "line-color": c.avenue, "line-width": width(1.5, 10) },
      },
      {
        id: "street-names",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "transportation_name",
        minzoom: 14,
        layout: {
          "symbol-placement": "line",
          "text-field": ["get", "name"],
          "text-font": ["Noto Sans Regular"],
          "text-size": 11,
        },
        ...label,
      },
      {
        id: "neighbourhoods",
        type: "symbol",
        source: "openmaptiles",
        "source-layer": "place",
        filter: ["match", ["get", "class"], ["city", "suburb", "neighbourhood"], true, false],
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Noto Sans Regular"],
          "text-size": 13,
        },
        ...label,
      },
    ],
  };
}

/** Our own layers, on the "places" (clustered) and "selected" sources. */
export function cafeLayers(theme: Theme): LayerSpecification[] {
  const c = COLOURS[theme];
  return [
    {
      id: "clusters",
      type: "circle",
      source: "places",
      filter: ["has", "point_count"],
      paint: {
        "circle-color": c.pin,
        "circle-radius": 20,
        "circle-stroke-color": c.pin,
        "circle-stroke-width": 5,
        "circle-stroke-opacity": 0.25,
      },
    },
    {
      id: "cluster-count",
      type: "symbol",
      source: "places",
      filter: ["has", "point_count"],
      layout: { "text-field": "{point_count_abbreviated}", "text-font": ["Noto Sans Bold"] },
      paint: { "text-color": c.pinInk },
    },
    {
      id: "pins",
      type: "circle",
      source: "places",
      filter: ["!", ["has", "point_count"]],
      paint: {
        "circle-color": c.pin,
        "circle-radius": 11,
        "circle-stroke-color": c.pinInk,
        "circle-stroke-width": 3,
      },
    },
    {
      id: "selected",
      type: "circle",
      source: "selected",
      paint: {
        "circle-color": c.pinInk,
        "circle-radius": 13,
        "circle-stroke-color": c.pin,
        "circle-stroke-width": 8,
      },
    },
  ];
}
