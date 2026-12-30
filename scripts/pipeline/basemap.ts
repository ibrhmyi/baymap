import type {
  ExpressionSpecification,
  FilterSpecification,
  StyleSpecification,
  LayerSpecification,
} from "maplibre-gl";
import { TERRAIN_SOURCE } from "../../src/lib/terrain";

// The street network and labels use OpenFreeMap's OpenMapTiles schema.
// Compile just the layers used in SF, in draw order. Keep tiles relative
// until the browser knows which base path this build is served under.
export function basemap(): StyleSpecification {
  const bounds: [number, number, number, number] = [
    -122.56, 37.68, -122.323, 37.84,
  ];
  const vector = "openmaptiles";
  // One quiet, neutral palette at every zoom, in the manner of a dark-mode
  // system map: grey land and roads, near-black water, muted parks. The
  // companies' buildings carry the colour; nothing else competes with them.
  const LAND = "#1b1b1d";
  const dem = {
    type: "raster-dem" as const,
    tiles: ["/terrain/{z}/{x}/{y}.webp"],
    encoding: "terrarium" as const,
    tileSize: 256,
    minzoom: 10,
    maxzoom: 15,
    bounds,
    attribution: "USGS 3DEP via AWS Terrain Tiles",
  };
  const style: StyleSpecification = {
    version: 8,
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      [vector]: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
      [TERRAIN_SOURCE]: dem,
      // Separate caches for terrain and the shaded relief.
      hillshade: { ...dem },
    },
    terrain: { source: TERRAIN_SOURCE, exaggeration: 1 },
    sky: {
      "sky-color": "#0c0f15",
      "horizon-color": "#1a202b",
      "fog-color": "#141820",
      "sky-horizon-blend": 0.62,
      "horizon-fog-blend": 0.78,
      "fog-ground-blend": 0.84,
      "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 11, 1, 16, 0.62],
    },
    layers: [
      {
        id: "background",
        type: "background",
        paint: { "background-color": LAND },
      },
      {
        id: "water",
        type: "fill",
        source: vector,
        "source-layer": "water",
        filter: ["!=", ["get", "brunnel"], "tunnel"],
        paint: { "fill-color": "#0c121a" },
      },
      {
        id: "hillshade",
        type: "hillshade",
        source: "hillshade",
        paint: {
          // Igor shading keeps the big landforms and drops the fine,
          // terraced texture of the LiDAR model. Align illumination azimuth
          // (225 deg, SW) with the sun in mapStyle.ts, sun.ts, and landmarks3d.ts.
          "hillshade-method": "igor",
          "hillshade-exaggeration": 0.55,
          "hillshade-shadow-color": "#05070a",
          "hillshade-highlight-color": "#3d424b",
          "hillshade-accent-color": "#111419",
          "hillshade-illumination-direction": 225,
        },
      },
      {
        id: "coast",
        type: "line",
        source: vector,
        "source-layer": "water",
        filter: ["==", ["get", "class"], "ocean"],
        paint: {
          "line-color": "rgba(255, 255, 255, 0.09)",
          "line-width": 1,
        },
      },
    ],
  };

  for (const [layer, kind, color] of [
    ["landcover", "wood", "#15211b"],
    ["landuse", "park", "#1b2a22"],
  ] as const) {
    style.layers.push({
      id: layer + "-" + kind,
      type: "fill",
      source: vector,
      "source-layer": layer,
      filter: kind === "wood"
        ? ["in", ["get", "class"], ["literal", ["wood", "grass"]]]
        : ["==", ["get", "class"], kind],
      paint: {
        "fill-color": color,
        "fill-opacity": 0.92,
      },
    });
  }

  function aerial(id: string, zoom: number, extent: typeof bounds) {
    // Oversample the small island by one level so the entire shore still
    // has ground detail when viewed crosswise on a narrow screen.
    const island = id === "alcatraz";
    style.sources[id] = {
      type: "raster",
      tiles: ["/" + id + "/{x}/{y}.webp"],
      bounds: extent,
      tileSize: island ? 256 : 512,
      minzoom: zoom,
      maxzoom: zoom,
      attribution: "USDA / USGS The National Map",
    };
    style.layers.push({
      id,
      source: id,
      type: "raster",
      minzoom: island ? zoom - 1 : zoom,
      paint: {
        "raster-saturation": -1,
        "raster-brightness-max": 0.5,
        "raster-opacity": island ? 1 : [
          "interpolate",
          ["linear"],
          ["zoom"],
          zoom,
          0,
          zoom + 0.6,
          1,
        ],
      },
    });
  }
  // Aerial photos of parks and plazas read as game textures beside flat
  // grey streets; the city is drawn, not photographed. Only Alcatraz keeps
  // its imagery (in greyscale), standing in for paths the tiles lack.

  style.layers.push(
    {
      id: "waterway",
      type: "line",
      source: vector,
      "source-layer": "waterway",
      paint: {
        "line-color": "#0e1216",
        "line-width": ["interpolate", ["linear"], ["zoom"], 12.5, 0.4, 18, 0.9],
      },
    },
    {
      id: "pier",
      type: "fill",
      source: vector,
      "source-layer": "transportation",
      filter: [
        "all",
        ["==", ["geometry-type"], "Polygon"],
        ["==", ["get", "class"], "pier"],
      ],
      paint: { "fill-color": "#232325" },
    },
  );

  // The custom decks replace the draped through lanes. Keep off-ramps,
  // cross streets, and the roads past each abutment on the terrain.
  const onDeck: FilterSpecification = [
    "all",
    ["!=", ["get", "ramp"], 1],
    ["any",
      ["within", { type: "Polygon", coordinates: [[
        [-122.478, 37.8079], [-122.4762, 37.8079], [-122.479, 37.8324],
        [-122.4813, 37.8324], [-122.478, 37.8079],
      ]] }],
      ["within", { type: "Polygon", coordinates: [[
        [-122.3924, 37.7853], [-122.391, 37.7853], [-122.362, 37.8118],
        [-122.354, 37.817], [-122.3276, 37.8215], [-122.3276, 37.8224],
        [-122.35, 37.8198], [-122.361, 37.815], [-122.365, 37.812], [-122.3924, 37.7853],
      ]] }],
    ],
  ];
  // The two spans meet underground. Trace the upper bore once at map
  // scale, then fade the dashes out for close views of the portals.
  style.layers.push({
    id: "yerba-buena-tunnel",
    type: "line",
    source: vector,
    "source-layer": "transportation",
    maxzoom: 17,
    filter: [
      "all",
      ["==", ["get", "class"], "motorway"],
      ["==", ["get", "brunnel"], "tunnel"],
      ["!=", ["get", "layer"], -2],
      onDeck,
    ],
    paint: {
      "line-color": "#8e8e93",
      "line-dasharray": [2.5, 2.5],
      "line-width": ["interpolate", ["linear"], ["zoom"], 12, 1, 16, 2.2],
      "line-opacity": ["interpolate", ["linear"], ["zoom"], 15.5, 0.65, 17, 0],
    },
  });
  const road = (
    id: string,
    classes: string[],
    paint: Extract<LayerSpecification, { type: "line" }>["paint"],
    minzoom = 0,
  ) => {
    const filter: FilterSpecification = [
      "all",
      ["==", ["geometry-type"], "LineString"],
      ["in", ["get", "class"], ["literal", classes]],
      ["!=", ["get", "brunnel"], "tunnel"],
    ];
    if (id.startsWith("motorway")) filter.push(["!", onDeck]);
    if (id === "paths")
      filter.push(["!", ["all", ["==", ["get", "brunnel"], "bridge"], onDeck]]);
    style.layers.push({
      id,
      type: "line",
      source: vector,
      "source-layer": "transportation",
      minzoom,
      filter,
      layout: id === "paths"
        ? { "line-cap": "butt", "line-join": "miter" }
        : { "line-cap": "round", "line-join": "round" },
      paint,
    });
  };
  road("paths", ["pier", "path"], {
    "line-color": "#232325",
    "line-width": ["interpolate", ["linear"], ["zoom"], 13.5, 0.4, 18, 0.9],
  }, 13.5);
  const local = ["minor", "service", "track"];
  road(
    "sidewalks",
    local,
    {
      "line-color": "#29292b",
      "line-width": [
        "interpolate",
        ["exponential", 2],
        ["zoom"],
        15,
        5.5,
        20,
        176,
      ],
      "line-opacity": ["interpolate", ["linear"], ["zoom"], 15, 0, 18, 0.48],
    },
    15,
  );
  for (const { id, classes, width, color } of [
    { id: "minor", classes: local, width: 2, color: "#262628" },
    {
      id: "major",
      classes: ["primary", "secondary", "tertiary", "trunk"],
      width: 3.5,
      color: "#303032",
    },
    { id: "motorway", classes: ["motorway"], width: 4.8, color: "#3a3a3c" },
  ]) {
    road(id, classes, {
      "line-color": color,
      "line-width": [
        "interpolate",
        ["exponential", 2],
        ["zoom"],
        12,
        id === "minor" ? 0.6 : id === "major" ? 1 : 1.4,
        14,
        width,
        19,
        width * 32,
      ],
      "line-opacity": 1,
    });
    if (id !== "minor")
      road(
        id + "-markings",
        classes,
        {
          "line-color": "#5c5c60",
          "line-width": [
            "interpolate",
            ["exponential", 2],
            ["zoom"],
            15,
            0.35,
            20,
            3.2,
          ],
          "line-dasharray": [14, 20],
          "line-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            15,
            0,
            18,
            0.3,
          ],
        },
        15,
      );
  }
  // Use the island's own paths in place of city-width service roads.
  aerial("alcatraz", 16, [-122.426, 37.824, -122.42, 37.830]);
  // Major streets name the district view, and every street once you are
  // among them. Neighbourhood names are set with the pins, in Labels.tsx, so
  // the two never collide.
  const streetName = (
    id: string,
    classes: string[] | null,
    minzoom: number,
  ) =>
    style.layers.push({
      id,
      type: "symbol",
      source: vector,
      "source-layer": "transportation_name",
      minzoom,
      filter: [
        "all",
        ["==", ["geometry-type"], "LineString"],
        ["!=", ["get", "class"], "ferry"],
        ["!", ["all", ["==", ["get", "class"], "motorway"], onDeck]],
        ...(classes
          ? [["in", ["get", "class"], ["literal", classes]] as ["in", ExpressionSpecification, ExpressionSpecification]]
          : []),
      ],
      layout: {
        "symbol-placement": "line",
        "symbol-spacing": 400,
        "text-field": [
          "case",
          ["==", ["get", "class"], "motorway"],
          ["to-string", ["get", "ref"]],
          ["coalesce", ["get", "name_en"], ["get", "name"]],
        ],
        "text-font": ["Noto Sans Regular"],
        "text-max-angle": 30,
        // Lying on the road, as if painted there, and growing with it.
        "text-pitch-alignment": "map",
        "text-rotation-alignment": "map",
        "text-size": ["interpolate", ["linear"], ["zoom"], 14, 11, 16, 14, 18, 18],
      },
      paint: {
        "text-color": "#8e8e93",
        "text-halo-color": LAND,
        "text-halo-width": 1.2,
      },
    });
  // Major streets from district scale; every street from 16.5, once the
  // alleys between towers have room. Two layers, so the major names do not
  // repeat once the full set draws.
  streetName("street-names-major", ["primary", "secondary", "tertiary", "trunk", "motorway"], 14);
  streetName("street-names", null, 16.5);
  const major = style.layers.at(-2)!;
  major.maxzoom = 16.5;
  return style;
}
