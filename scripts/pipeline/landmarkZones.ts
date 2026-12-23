// Build rotated GeoJSON exclusion polygons so raw OpenFreeMap gray context boxes
// are cleanly carved out underneath every bespoke 3D landmark!
function exclusionRect(
  lng: number,
  lat: number,
  wM: number,
  dM: number,
  geoAngleDeg: number,
): number[][] {
  const rad = (geoAngleDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const mLng = 111195 * Math.cos((lat * Math.PI) / 180);
  const mLat = 111195;
  const hw = wM / 2;
  const hd = dM / 2;
  const pts: [number, number][] = [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
    [-hw, -hd],
  ];
  return pts.map(([x, y]) => {
    const e = x * c - y * s;
    const n = x * s + y * c;
    return [Number((lng + e / mLng).toFixed(6)), Number((lat + n / mLat).toFixed(6))];
  });
}

// W2–W6 are surrounded by open water. The third is the broad central anchorage.
export const westSpanPiers: [number, number, number, number][] = [
  [-122.385823, 37.790752, 28, 48],
  [-122.380648, 37.795589, 28, 48],
  [-122.37786, 37.79819, 84, 54],
  [-122.37508, 37.800788, 28, 48],
  [-122.369899, 37.805602, 28, 48],
];

export const LANDMARK_EXCLUSION_ZONES: GeoJSON.Feature<GeoJSON.MultiPolygon> = {
  type: "Feature",
  properties: {},
  geometry: {
    type: "MultiPolygon",
    coordinates: [
      // South tower fender and Fort Point under the Golden Gate arch.
      [exclusionRect(-122.4778915, 37.8140235, 43, 66, 95.3)],
      [exclusionRect(-122.477048, 37.810527, 90, 100, 95.3)],
      // Bay Bridge W2–W6 and the self-anchored east tower. Only cut
      // the offshore piers so buildings beneath the approach survive.
      ...westSpanPiers.map(([lng, lat, w, d]) => [exclusionRect(lng, lat, w, d, 50)]),
      [exclusionRect(-122.358506, 37.815265, 38, 38, 35)],
      // Oracle Park full block (King St, 3rd St, 2nd St, McCovey Cove)
      [exclusionRect(-122.38945, 37.77855, 290, 260, 45)],
      // The remaining Third Street corner beside the O’Doul gate.
      [exclusionRect(-122.390921, 37.777746, 57, 24, -45)],
      // Palace of Fine Arts (Rotunda + Colonnade + Exhibition Hall + Lagoon)
      [exclusionRect(-122.44872, 37.8029, 165, 295, 9.1)],
      // Painted Ladies 710-722 Steiner St row
      [exclusionRect(-122.43266, 37.77625, 30, 68, 9.0)],
      // SF City Hall full block
      [exclusionRect(-122.41923, 37.77928, 120, 152, 9.1)],
      // Transamerica Pyramid block
      [exclusionRect(-122.40278, 37.79518, 76, 78, 9.3)],
      // SFMOMA block
      [exclusionRect(-122.40062, 37.78592, 134, 96, -45.5)],
      // de Young Museum
      [exclusionRect(-122.46872, 37.7715, 178, 92, 41.6)],
      // Cal Academy of Sciences
      [exclusionRect(-122.46609, 37.76983, 170, 145, 42.0)],
      // Chase Center & Thrive City block
      [exclusionRect(-122.38742, 37.76789, 195, 195, 4.5)],
      // The corner office towers continue beyond the arena's footprint.
      [exclusionRect(-122.388405, 37.767963, 115, 188, 4.5)],
      // Ferry Building & waterfront nave
      [exclusionRect(-122.39342, 37.79555, 226, 76, -53.9)],
      // Coit Tower hilltop
      [exclusionRect(-122.40583, 37.80238, 46, 46, 9.2)],
      // Asian Art Museum
      [exclusionRect(-122.41598, 37.78025, 124, 78, 8.2)],
      // Exploratorium Pier 15
      [exclusionRect(-122.39777, 37.8018, 265, 78, 35.4)],
    ],
  },
};
