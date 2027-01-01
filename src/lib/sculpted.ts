// Office levels end below the architectural crown on these models.
export const OFFICE_TOWERS = new Map([
  [
    "b-600-montgomery-st",
    { name: "Transamerica Pyramid", occupiedHeight: 212, bearing: 154 },
  ],
  [
    "b-415-mission-st",
    { name: "Salesforce Tower", occupiedHeight: 270, bearing: -30 },
  ],
  [
    "b-181-fremont-st",
    { name: "181 Fremont", occupiedHeight: 205, bearing: 26 },
  ],
  [
    "b-535-mission-st",
    { name: "535 Mission", occupiedHeight: 113.4, bearing: -28 },
  ],
  [
    "b-555-california-st",
    { name: "555 California", occupiedHeight: 226.7, bearing: 10 },
  ],
]);

/** Buildings drawn as hand-built models instead of extruded footprints. */
export const SCULPTED_MONUMENT_BUILDING_IDS = new Set([
  ...OFFICE_TOWERS.keys(),
  "b-1-warriors-way", // Chase Center
  // Uber's two office towers beside it, part of the same model (thriveCity.ts)
  "b-1655-3rd-st",
  "b-1725-3rd-st",
  "b-1-telegraph-hill-blvd", // Coit Tower
  "b-1-ferry-building", // Ferry Building (SHACK15 stays clickable via sculpted-hit)
  // The museums' own copper hall and living roof, not a white box over them
  "b-50-hagiwara-tea-garden-dr", // de Young
  "b-55-music-concourse-dr", // California Academy of Sciences
  "b-151-3rd-st", // SFMOMA
  "b-200-larkin-st", // Asian Art Museum
  "b-747-howard-st", // Moscone Center
]);

/**
 * Company buildings whose street-level model stands over their walls and their
 * roof. The plain building shows from afar and until the model has loaded, and
 * then stays inside it, so it wears nothing that would stick out: no roof cap,
 * parapet, plant or drawn facade. The model lights the chosen floor itself.
 */
export const WRAPPED = new Map([
  ["b-1011-3rd-st", { name: "The Canyon", occupiedHeight: 73.3 }], // canyon.ts
]);

/** The model that stands for a building, where it has one of its own. */
export const MODEL_NAMES = new Map([
  ...[...WRAPPED].map(([id, model]) => [id, model.name] as const),
  ...[...OFFICE_TOWERS].map(([id, tower]) => [id, tower.name] as const),
  ["b-1-warriors-way", "Chase Center"],
  ["b-1-telegraph-hill-blvd", "Coit Tower"],
  ["b-1-ferry-building", "Ferry Building"],
  ["b-50-hagiwara-tea-garden-dr", "de Young"],
  ["b-55-music-concourse-dr", "Cal Academy"],
  ["b-151-3rd-st", "SFMOMA"],
  ["b-200-larkin-st", "Asian Art Museum"],
  ["b-747-howard-st", "Moscone South"],
]);
