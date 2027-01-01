import type { Site } from "./catalog";
import {
  BATTERY_WORKS, FOLSOM, PLOW_WORKS, MINNA, SECOND, MONADNOCK, PHELAN,
} from "./officeFronts";
import { TOWNSEND } from "./townsend";
import { foundrySquare } from "./foundrySquare";
import { thirdStreet } from "./thirdStreet";

/**
 * What a building's walls are really like. The year and the structure come
 * from the assessor's roll (data/sf/building-facts.json); the kind follows
 * from them, as San Francisco built: brick lofts until the war, stone-faced
 * towers downtown, precast frames in the sixties, granite in the eighties,
 * glass since. Buildings known by their walls are listed by hand. Colours
 * that are not are drawn from the ones common to that kind.
 */
export type Kind =
  | "glass" | "loft" | "palazzo" | "frame" | "ribbon" | "stucco" | "piers" | "granite" | "hoods" | "bowed"
  | "commons" | "serrated" | "crate" | "fins" | "tilted" | "shingle" | "finned" | "grooved" | "basalt";

/** Kinds that are a skin of glass hung on the floors, with no wall between. */
export const curtains = new Set<Kind>(["glass", "commons", "tilted", "shingle", "finned"]);

export type Character = {
  kind: Kind;
  /** Wall colour, 0xrrggbb. */
  wall: number;
  /** Glass tint, 0xrrggbb. */
  glass: number;
  /** The stone its lowest storeys are faced with, and how many they are. */
  base?: [wall: number, storeys: number];
};

export type Rhythm = {
  /** Windows to a 4.2 m bay. */
  per: number;
  /** Share of a window's width that is wall. */
  pier: number;
  /** Sill and head, as a share of the storey. */
  sill: number;
  head: number;
  /** How far the glass sits back, in metres. */
  depth: number;
};

export const rhythms: Record<Kind, Rhythm> = {
  glass: { per: 3, pier: 0.05, sill: 0.17, head: 0.985, depth: 0.05 },
  loft: { per: 1, pier: 0.24, sill: 0.24, head: 0.87, depth: 0.34 },
  palazzo: { per: 2, pier: 0.46, sill: 0.2, head: 0.8, depth: 0.42 },
  frame: { per: 2, pier: 0.3, sill: 0.24, head: 0.86, depth: 0.62 },
  ribbon: { per: 3, pier: 0.04, sill: 0.36, head: 0.88, depth: 0.2 },
  stucco: { per: 2, pier: 0.5, sill: 0.27, head: 0.8, depth: 0.16 },
  piers: { per: 3, pier: 0.4, sill: 0.2, head: 0.95, depth: 0.5 },
  granite: { per: 2, pier: 0.32, sill: 0.25, head: 0.84, depth: 0.24 },
  hoods: { per: 1, pier: 0.1, sill: 0.14, head: 0.93, depth: 0.7 },
  bowed: { per: 1, pier: 0.26, sill: 0.24, head: 0.94, depth: 0.1 },
  commons: { per: 3, pier: 0.06, sill: 0.03, head: 0.985, depth: 0.05 },
  serrated: { per: 1, pier: 0.04, sill: 0.42, head: 0.96, depth: 0.14 },
  crate: { per: 14 / 9, pier: 0.2, sill: 0.04, head: 0.9, depth: 0.9 },
  fins: { per: 3, pier: 0.17, sill: 0.3, head: 0.97, depth: 0.62 },
  tilted: { per: 1, pier: 0.02, sill: 0.03, head: 0.985, depth: 0.05 },
  shingle: { per: 2, pier: 0.05, sill: 0.03, head: 0.97, depth: 0.05 },
  finned: { per: 3, pier: 0.05, sill: 0.17, head: 0.985, depth: 0.05 },
  grooved: { per: 2, pier: 0.4, sill: 0.27, head: 0.97, depth: 0.55 },
  basalt: { per: 1.5, pier: 0.36, sill: 0.02, head: 0.89, depth: 0.9 },
};

const walls: Record<Kind, number[]> = {
  glass: [0x9aa6b0, 0xaab2b8, 0x7f8a95, 0xb9bfc2],
  loft: [0x96503d, 0x7f4535, 0xa4604a, 0xb39a78, 0xc4beb0, 0x8a5a47],
  palazzo: [0xcfc4ad, 0xd8d2c4, 0xc2ac8a, 0xb9b4a8],
  frame: [0xd3cdbf, 0xc4b9a4, 0xb8b4aa],
  ribbon: [0xc8c0b0, 0xb4b0a8, 0xd5d0c6, 0xa89c8c],
  stucco: [0xd6cfc0, 0xb9b8b2, 0xc9b596, 0x9ea4a4],
  piers: [0xcbbfa9, 0xc0b6a4, 0xd4cec0],
  granite: [0xb5a294, 0xa9a29b, 0xbdb0a2],
  hoods: [0xd9d7d1],
  bowed: [0xbab8b3],
  commons: [0x9c8468],
  serrated: [0xa78c7d],
  crate: [0xe4e0d4],
  fins: [0xb4b8ba],
  tilted: [0xc4cdd4],
  shingle: [0x59626a],
  finned: [0xd5d9da],
  grooved: [0xb9b2a7],
  basalt: [0xe6e1d5],
};
const tints: Record<Kind, number[]> = {
  glass: [0x7f9fb4, 0x7ba39f, 0x8a9cae, 0x6f8ea6],
  loft: [0x6f7f88], palazzo: [0x6b7880], frame: [0x5b636a],
  ribbon: [0x66777f, 0x5c6a72], stucco: [0x74838a], piers: [0x5a5550, 0x5b646b],
  granite: [0x67808a, 0x5f7480],
  hoods: [0x6d8796],
  bowed: [0x5f7480],
  commons: [0x8a9aa2],
  serrated: [0x6d7a80],
  crate: [0x4b555b],
  fins: [0x59646c],
  tilted: [0x5b86b5],
  shingle: [0x5d7484],
  finned: [0x8fa9b5],
  grooved: [0x6f9c94],
  basalt: [0x5f727d],
};

const known: Record<string, [Kind, number, number?, Character["base"]?]> = {
  "b-2325-3rd-st": ["loft", 0x8c4a3a], // American Can Company, 1915: a red brick factory; the shade is a guess
  "b-250-montgomery-st": ["granite", 0xc6bca8, 0x5f7480, [0x9c8f88, 2]], // Heller & Leake, 1986: precast tinted like limestone over granite; the shades are guesses
  "b-225-bush-st": ["palazzo", 0xcbc1ab], // Standard Oil, 1922: buff granite and terracotta
  "b-140-new-montgomery-st": ["piers", 0xd2ccbd], // Pacific Telephone, 1925: speckled terracotta
  "b-114-sansome-st": ["palazzo", 0xd0c3a8], // Adam Grant Building
  "b-350-bush-st": ["palazzo", 0xd9d3c4], // Mining Exchange, 1923
  "b-425-market-st": ["frame", 0xb4aea4, 0x4f5a60], // SOM, 1973: angled panels of anodized aluminium
  "b-50-california-st": ["piers", 0xe0dbd0, 0x65747c], // Welton Becket, 1972: white precast columns
  "b-50-fremont-st": ["granite", 0xb3aaa2, 0x64767f], // SOM, 1985: glass and stone in stepped bays
  "b-535-mission-st": ["glass", 0xaebac2, 0x86a6bc], // 2014: a skin of silver-blue glass
  "b-222-2nd-st": ["shingle", 0x59626a, 0x5d7484], // Phifer, 2016: glass lapped like shingles, each pane trimmed in dark aluminium
  "b-150-drumm-st": ["piers", 0xbfb5a4, 0x4a5055], // Embarcadero Center, Portman: concrete ribs, tall windows
  "b-301-clay-st": ["piers", 0xbfb5a4, 0x4a5055],
  "b-201-clay-st": ["piers", 0xbfb5a4, 0x4a5055],
  "b-101-clay-st": ["piers", 0xbfb5a4, 0x4a5055],
  "b-1-california-st": ["piers", 0xe4e1d8, 0x2b2f33], // 1969: white columns, black curtain wall
  "b-1-bush-st": ["glass", 0xaeb9b3, 0x6d9a88], // Crown Zellerbach, SOM, 1959: green-tinted glass and aluminum; the shades are guesses
  "b-539-bryant-st": ["loft", 0xc7b48e, 0x3a4248], // Nathaniel Blaisdell for Shreve & Company, 1912: painted concrete and steel sash. See bryant539.ts
  "b-450-pacific-ave": ["loft", 0xa66a4e, 0x3c4347], // stables, rebuilt after 1906: brick. See pacific450.ts
  "b-457-bryant-st": ["stucco", 0x35525a, 0x3c4549], // Daniel McIsaac, 1909: wood, painted teal. See bryant457.ts
  "b-48-stockton-st": ["palazzo", 0xcfc7b5, 0x3f4a50], // Lansburgh & Joseph, 1909: cream stucco, windows between piers. See stockton48.ts
  "b-3180-18th-st": ["stucco", 0x8f908c, 0x33393c], // Thomas J. Welsh, 1902: wood, painted grey. See trunkFactory.ts
  "b-1-market-st": ["palazzo", 0x8f5140, 0x39434a], // Bliss & Faville, 1917: red brick and terracotta. See market1.ts
  "b-430-california-st": ["ribbon", 0xb3aea3, 0x323c44], // Anshen & Allen, 1967: slotted concrete between ribbons of glass. See california430.ts
  "b-88-stevenson-st": ["stucco", 0xcdc8bd], // 1907, three plain storeys; its back is drawn from the city's elevation. See stevenson88.ts
  "b-604-mission-st": ["palazzo", 0xd9d5c9], // Atlas Building, 1904, Art Deco since the 1930s. See atlas604.ts
  "b-612-howard-st": ["loft", 0xd6d2c8], // Merritt Building, 1907. See merritt612.ts
  "b-639-howard-st": ["stucco", 0x71674f], // 1910, refaced in olive stucco. See howard639.ts
  "b-611-mission-st": ["loft", 0x99908a], // Koret Building, 1907, Art Deco stucco. See koret611.ts
  "b-649-mission-st": ["loft", 0xa39070], // Veronica Building, 1907. See veronica649.ts
  "b-660-mission-st": ["loft", 0xa39781], // Textile Building, 1906. See textile660.ts
  "b-135-mississippi-st": ["loft", 0x958a78], // Berger & Carter, about 1925: concrete. See mississippi135.ts
  "b-251-rhode-island-st": ["loft", 0x746d54], // 1925 works, olive stucco. See rhodeIsland251.ts
  "b-290-division-st": ["loft", 0xbdad90], // Richmond Sanitary, 1924: concrete. See division290.ts
  "b-398-kansas-st": ["loft", 0x8b4d3a], // General Electric, 1912: brick. See kansas398.ts
  "b-1300-bryant-st": ["ribbon", 0xcfccc4], // An ice plant, 1962. See bryant1300.ts
  "b-450-alabama-st": ["loft", 0xbfa5a1], // Minnesota Mining, 1942: pink stucco. See alabama450.ts
  "b-150-sutter-st": ["glass", 0x4b6478, 0x5e6f78], // Hallidie Building, Willis Polk, 1918: a curtain wall in blue and gold ironwork. See hallidie.ts
  "b-79-new-montgomery-st": ["palazzo", 0xd5d1c4], // 77 New Montgomery, 1913 and 1920: painted concrete. See newMontgomery77.ts
  "b-660-york-st": ["loft", 0x87594a], // Timothy Hopkins Warehouse, Henry A. Schulze, 1908: brick. See hopkins.ts
  "b-1040-mariposa-st": ["loft", 0x5b7a80], // Yosemite Chemical, 1946: blue concrete and yellow block. See mariposa1040.ts
  "b-1-sutter-st": ["palazzo", 0xcbc6ba], // Flatiron Building, 1913: concrete and stucco, bay windows of iron. See flatiron.ts
  "b-438-shotwell-st": ["loft", 0x8f4a3e], // Old Homestead Bakery, 1918: brick. See shotwell438.ts
  "b-255-potrero-ave": ["loft", 0x6f4238], // Forderer Cornice Works, 1924: clinker brick. See potrero255.ts
  "b-350-treat-ave": ["loft", 0xd3d2cd], // Works of 1944, white stucco. See treat350.ts
  "b-396-treat-ave": ["loft", 0x7d6047], // A frame factory, 1941: rusty corrugated iron. See treat396.ts
  "b-660-alabama-st": ["loft", 0x7f9f8f], // Pelton Water Wheel, 1914 and later: green iron. See alabama660.ts
  "b-2122-bryant-st": ["loft", 0x5d454a], // 1950, plum stucco. See bryant2122.ts
  "b-999-brannan-st": ["ribbon", 0x8fa39c], // California Data Mart, 1986: glass block. See brannan999.ts
  "b-2445-16th-st": ["loft", 0xd6d6d2], // 1924 garage, white concrete. See sixteenth2445.ts
  "b-150-mississippi-st": ["loft", 0xcbb99a], // Late Moderne, 1945: cream stucco. See mississippi150.ts
  "b-340-kansas-st": ["loft", 0xcfcdc6], // 1941, white stucco. See kansas340.ts
  "b-400-treat-ave": ["loft", 0xb3aea4], // 1988, pale stucco. See treat400.ts
  "b-438-treat-ave": ["loft", 0xaea39d], // Thomas Draying & Rigging, 1947: concrete block. See treat438.ts
  "b-2505-mariposa-st": ["loft", 0x8d9a9f], // Sunset Scavenger, 1923: blue-grey stucco. See mariposa2505.ts
  "b-680-8th-st": ["ribbon", 0xb59d92], // Sobel Design, 1956: rosy stucco. See eighth680.ts
  "b-41-decatur-st": ["loft", 0xcac5ba], // National Carbon Coke, 1918: white concrete. See decatur41.ts
  "b-1-front-st": ["frame", 0xacb1b4, 0x24282c], // 1979: aluminum and black windows. See front1.ts
  "b-44-montgomery-st": ["fins", 0xc3c8ca, 0x59646c], // John Graham, 1967: aluminum and glass behind upright louvers. See montgomery44.ts
  "b-560-mission-st": ["glass", 0x2f4d3e, 0x7f9891], // Pelli, 2002: a grid of forest-green metal
  "b-555-mission-st": ["glass", 0xb7c5be, 0x84b09f], // KPF, 2008: translucent green, glass fins
  "b-350-mission-st": ["tilted", 0xc4cdd4, 0x5b86b5], // SOM, 2015: panes tipped by turns to the sky and the street
  "b-235-montgomery-st": ["palazzo", 0xd9cdb5], // Russ Building, 1927: pale terracotta
  "b-465-california-st": ["palazzo", 0xbcaa99], // Merchants Exchange, 1904: Tennessee granite and brick
  "b-505-montgomery-st": ["granite", 0xaeb1b3], // SOM, 1988: polished Barre Gray granite
  [FOLSOM]: ["hoods", 0xd9d7d1], // Gensler, 2022: some 700 sunshade hoods over the windows
  "b-580-california-st": ["bowed", 0xbab8b3], // Johnson/Burgee: bay windows between round granite columns; the grey is a guess
  "b-345-california-st": ["granite", 0xc4c1bb, 0x6d838c], // SOM, 1986: grey and white granite
  "b-303-2nd-st": ["granite", 0xc6bbad], // built 1988, a year the roll lacks; the stone itself is a guess
  "b-650-california-st": ["crate", 0xe8e4d9], // Hartford Building, SOM, 1964: glass set deep in a grid of white precast
  // Primiani Weaver, 1981: precast panels, bronze glass, a lobby in travertine; the shades are guesses. Its terraces: mission201.ts
  "b-201-mission-st": ["frame", 0xb9aa92, 0x5d4d3e, [0xcbbb9d, 2]],
  "b-50-hawthorne-st": ["glass", 0xb4bbbe, 0x7e98a4], // 1964; a curtain wall in place of its precast front since 2014, SOM; the tints are guesses
  "b-1-sansome-st": ["granite", 0xb1b3b4, 0x64767f], // 1984: grey granite and glass
  "b-45-fremont-st": ["frame", 0xcabda4],
  "b-27-south-park-st": ["loft", 0x8e5642], // 1919: brick over concrete, the shade a guess. See southParkBrick.ts
  "b-14-mint-plz": ["loft", 0xc4b9a6], // George Haas & Sons' candy factory, 1907: painted brick; the paint is a guess
  "b-645-harrison-st": ["ribbon", 0xc4beb0, undefined, [0x8f8c85, 1]], // 1947: stucco over smooth concrete. See harrison645.ts
  "b-101-spear-st": ["piers", 0xcfc8ba], // Rincon Annex, Gilbert Stanley Underwood, 1940; the shade is a guess. See rinconAnnex.ts
  "b-2-harrison-st": ["loft", 0x945a40], // Hills Bros. Coffee, George Kelham, 1925: brown-red brick, the shade a guess. See hillsBros.ts
  "b-345-spear-st": ["loft", 0x9c6a48], // Hills Plaza, Whisler-Patri, about 1990: brown brick to match the old plant beside it; the shade is a guess
  "b-375-alabama-st": ["loft", 0xe2ddd2], // About 1925: white concrete piers and steel sash. See alabama375.ts
  "b-717-california-st": ["loft", 0xb48a5f], // Sing Fat, 1907: buff brick under a pagoda. See singFat.ts
  "b-300-california-st": ["frame", 0xc5bba5, 0x4a4038, [0xb9a69c, 1]], // Plaster and bronze over granite. See california300.ts
  "b-98-battery-st": ["loft", 0xa98a60], // Buff brick, four and six bays. See battery98.ts
  "b-144-townsend-st": ["loft", 0x7c745f], // H. C. Baumann, 1922: scored stucco, olive paint. See townsend144.ts
  "b-800-market-st": ["palazzo", 0xada595, 0x5b6468, [0x4a4d50, 2]], // 1908: a round corner tower and fluted panels. See market800.ts
  "b-350-rhode-island-st": ["frame", 0x9b9689, 0x5f7f80], // Concrete panels, glass bays and wooden screens. See rhodeIsland350.ts
  "b-981-mission-st": ["stucco", 0x48484a], // Black stucco over marble columns in 2015. See mission981.ts
  "b-555-de-haro-st": ["stucco", 0xb9b3a4], // a wooden soap factory, moved here in 1917; the paint is a guess. See pioneerSquare.ts
  "b-180-sansome-st": ["piers", 0xb0a48e, 0x4d4238, [0xbdb19b, 2]], // Tan concrete over a plain base. See sansome180.ts
  "b-3130-20th-st": ["stucco", 0x54565c], // Painted concrete, 1949. See twentieth3130.ts
  "b-100-potrero-ave": ["loft", 0x92553f], // 1910: brick and timber, the shade a guess
  // The Hewes Building, 1908, Reid Brothers: its cornice gone, its base covered,
  // painted stucco for a wall, but still its old grid of windows. The paint, the
  // glass and the shops' dark base are guesses.
  // https://sfyimby.com/2025/04/office-to-residential-conversion-at-995-market-street-san-francisco.html
  // https://rainbow415.com/projects/995-market/
  "b-995-market-st": ["frame", 0xb7bbb9, 0x5b6d78, [0x4c5052, 1]],
  "b-1111-8th-st": ["glass", 0xb4b1a8, 0x7d949c], // 1951, SOM: a bus garage of glass and concrete. See greyhound.ts
  "b-139-townsend-st": ["loft", 0x8a5340], // Haslett Warehouse Co., 1909: brick; its shade is a guess
  "b-32-page-st": ["loft", 0x9a6148], // 1907: brick and timber, the shade a guess
  "b-180-townsend-st": ["loft", 0x95543f], // California Wine Association, 1905: brick, the shade a guess
  "b-185-berry-st": ["loft", 0xc3baa9], // concrete, 1991, and two storeys of steel from 2008. See chinaBasin.ts
  "b-28-2nd-st": ["loft", 0xc9bda6], // Schwabacher Building, 1914: concrete. See schwabacher.ts
  "b-560-davis-st": ["loft", 0x96583f], // 1981: brick; its shade and the windows are guesses
  "b-201-3rd-st": ["frame", 0xb7b2a7, 0x66777f], // 1983: concrete and glass; the grid and the shades are guesses
  "b-575-market-st": ["granite", 0xc9c2b4], // Hertzka & Knowles, 1975: pale stone, single windows
  "b-1-post-st": ["piers", 0x81776f, 0x4a4e50], // Welton Becket, 1969: strokes of dark granite; how dark is a guess
  "b-100-montgomery-st": ["frame", 0xe6e3dc, 0x66747c], // 1955: white marble, windows framed in aluminum
  "b-101-montgomery-st": ["granite", 0xc9bfae], // 1984: precast concrete; the shade is a guess. Its scalloped front: montgomery101.ts
  // Hamm's brewery, 1915: brick, with steel windows of 2012; the shade of the brick is a guess. Its canopy: hammsBuilding.ts
  "b-1550-bryant-st": ["loft", 0x8f5240],
  "b-201-spear-st": ["serrated", 0x86594a, 0x66727a], // 1984: brown brick, folded like an accordion; the shades and the bands are guesses
  // Stevenson Place, KMD, 1986: a fluted tower of precast concrete and French granite. The shades, and how high the granite goes, are guesses.
  "b-71-stevenson-st": ["grooved", 0xc4b8a8, 0x71858c, [0xa9958a, 2]],
  "b-315-montgomery-st": ["palazzo", 0xcabda4], // Commercial Union Assurance, George Kelham, 1921: Renaissance Revival; the shade is a guess
  "b-101-california-st": ["serrated", 0xa78c7d, 0x6d7a80], // Johnson/Burgee, 1982: bands of granite and glass, folded like a fan
  "b-595-market-st": ["ribbon", 0xb7a797], // SOM, 1979: a hexagon banded with ribbon windows; the colour is a guess
  "b-525-market-st": ["glass", 0xb9bdbf, 0x5f6e78], // Warnecke, 1973: aluminum and glass from floor to ceiling; the tints are guesses
  "b-50-beale-st": ["glass", 0x6b5744, 0x75604a], // SOM, 1967: bronze anodized aluminum round solar bronze glass. See beale50.ts
  "b-353-sacramento-st": ["ribbon", 0xb9bcbc, 0x5d6b73], // SOM, 1983: metal panels; the bands and the grey are guesses
  "b-301-howard-st": ["glass", 0x8e9ba3, 0x7e9db2], // Gensler, 1988: reflective glass; its tint is a guess
  "b-333-bush-st": ["piers", 0xb48f82, 0x55616a], // SOM, 1986: polished rose granite, drawn upward; the piers' spacing is a guess
  // Kelham, 1920: brick over three storeys of carved limestone; both shades are guesses
  "b-351-california-st": ["palazzo", 0xa98264, 0x6b7880, [0xd3cab8, 3]],
  // Stern, 2001: limestone over six storeys of red brick; the shades are guesses. Its foot: gapBase.ts
  "b-2-folsom-st": ["loft", 0xcdbb98, 0x5f7078, [0x96503a, 6]],
  "b-550-kearny-st": ["frame", 0xe6e3dc, 0x7a6248], // 1957: polished white marble, solar bronze glass framed in metal
  "b-49-stevenson-st": ["frame", 0xcfc6b6], // 1989: panels of glass fibre concrete by Clark Pacific; their shade and depth are guesses
  "b-1-montgomery-st": ["palazzo", 0xb3ada2], // Polk, 1908: Sierra granite; its fronts: oneMontgomery.ts
  "b-1-maritime-plz": ["glass", 0x4d443b, 0x6b5a48], // SOM, 1967: brown glass; the shades are guesses. Its bracing: maritimePlaza.ts
  "b-250-howard-st": ["glass", 0xaebcc6, 0x6489ab], // Goettsch, 2018: glass from floor to ceiling, tinted dark blue
  "b-456-montgomery-st": ["glass", 0xaab0b3, 0x6f838c], // Roger Owen Boyer, 1985: aluminum and glass; the tints are guesses
  "b-680-folsom-st": ["finned", 0xd5d9da, 0x8fa9b5], // SOM reclad it in 2014, with sunshade fins to the northwest
  "b-100-1st-st": ["grooved", 0xb9b2a7, 0x6f9c94], // SOM with Heller & Leake, 1988: grooved granite in setbacks; the greys and the green are guesses
  "b-101-2nd-st": ["glass", 0xc9c2b2, 0x86a4ae],
  "b-600-16th-st": ["frame", 0xc6b79c, 0x7b98a0], // SmithGroup and ZGF, 2003: pale vein-cut stone in a deep lattice; the shades are guesses
  "b-501-2nd-st": ["loft", 0xb5ab9a], // Schmidt Lithograph, 1925: reinforced concrete, the colour a guess; three floors came in 1985
  "b-55-2nd-st": ["grooved", 0xc3bbad, 0x6fa392], // Heller Manus, 2002: granite and green glass, with limestone and aluminum; the shades are guesses
  "b-300-toni-stone-xing": ["basalt", 0xe6e1d5, 0x5f727d], // Henning Larsen, 2023: white precast folded like basalt columns
  "b-1090-dr-maya-angelou-ln": ["ribbon", 0xefece4, 0x5f727d], // WORKac, 2024: layers of white rippled precast
  "b-1275-market-st": ["granite", 0xa5776a, 0x5b666c], // State Fund, 1977: rust-coloured granite, for Dolby since 2015; the shade is a guess
  "b-300-howard-st": ["glass", 0xa8b0b4, 0x7f9fae],
  "b-400-howard-st": ["glass", 0xaeb6ba, 0x7ca79f],
  "b-500-howard-st": ["glass", 0xaeb6ba, 0x7ca79f],
  "b-505-howard-st": ["glass", 0xaeb6ba, 0x7ca79f],
  "b-405-howard-st": ["glass", 0xaeb6ba, 0x7ca79f],
  "b-1455-3rd-st": ["commons", 0x9c8468, 0x8a9aa2], // SHoP, 2021: clear glass between golden extrusions
  "b-1515-3rd-st": ["commons", 0x9c8468, 0x8a9aa2],
  "b-1800-owens-st": ["glass", 0xb4babd],
  "b-550-terry-a-francois-blvd": ["glass", 0xc4c3bd, 0x86a0a8], // STUDIOS, 2002: covered in glass; the tints are guesses
  "b-270-brannan-st": ["frame", 0x8f5341, 0x7b929d], // Pfau Long, 2016: red terracotta and curtain wall. See brannan270.ts
  "b-505-brannan-st": ["granite", 0xcfc4b0], // Heller Manus, 2018: limestone, white grids and glass
  // The shipyard's powerhouse, Weeks, 1912: concrete; and its office, Percy & Hamilton, 1896: brick. See pier70.ts
  "b-580-20th-st": ["loft", 0xcbbfa8],
  "b-560-20th-st": ["loft", 0x8b4636],
  "b-2-henry-adams-st": ["loft", 0x96553f], // Leo Devlin, 1915: red brick with blond courses
  "b-101-townsend-st": ["loft", 0xa07c58], // 1913: concrete, painted brown in 2014
  "b-400-montgomery-st": ["palazzo", 0xbfb29b], // Kohl Building, 1901: Colusa sandstone, the shade a guess
  "b-77-geary-st": ["loft", 0xc4c0b3], // Liebes Building: pale glazed terracotta, steel windows
  "b-650-townsend-st": ["loft", 0x8d4a3b, 0x39444b], // red brick and cream precast, dark glass
  "b-2300-harrison-st": ["loft", 0x92979c], // American Can Company, 1913: painted concrete
  "b-501-folsom-st": ["loft", 0x864a3b], // Gimbel Brothers, 1916: brick, the shade a guess
  "b-128-king-st": ["loft", 0xa25f43], // Garcia & Maggini, 1913: brick
  "b-123-townsend-st": ["loft", 0xa85d3f], // Southern Pacific warehouse, 1903: orange brick
  "b-165-jessie-st": ["loft", 0xcdc2ac], // California Demokrat, 1912: cream stucco
  "b-444-de-haro-st": ["loft", 0x72493d], // Western Can Company, 1927: concrete painted red brown
  "b-340-bryant-st": ["loft", 0xb6ab99], // 1932: pale painted concrete
  "b-660-market-st": ["palazzo", 0xd2cab7], // Gothic Revival, 1924: light terracotta
  "b-564-market-st": ["palazzo", 0xc9bfa9], // Chancery Building, 1923: rusticated terracotta
  "b-989-market-st": ["loft", 0xbdb29c], // 1907 loft; the colour is a guess
  "b-115-sansome-st": ["palazzo", 0xb3a288], // Standard Oil, 1912: sandstone and pressed brick
  "b-582-market-st": ["palazzo", 0xcfc4ad], // Hobart Building, 1914: sculpted terracotta
  "b-1355-market-st": ["loft", 0xb3a08e], // Western Furniture Exchange, 1937: buff terracotta
  "b-85-2nd-st": ["loft", 0x9f8972], // Wells Fargo, 1898: tan brick over pale stone
  "b-665-3rd-st": ["loft", 0xaea38f], // MJB Coffee, 1916: painted concrete, the colour a guess
  "b-731-market-st": ["palazzo", 0xb0aa9e], // Bancroft Building, 1908: painted stucco
  "b-475-brannan-st": ["loft", 0x8f5541], // brick, 1908, with two later storeys
  "b-410-townsend-st": ["loft", 0x8e5a45], // 1912: brick on timber over a concrete base
  "b-149-new-montgomery-st": ["loft", 0x94664f], // Henry Schulze, 1907: brick, the shade a guess
  "b-500-3rd-st": ["loft", 0xb0a690], // 1927: reinforced concrete, the colour a guess
  "b-685-mission-st": ["frame", 0xc5bfb1, 0x4a5157], // St. Regis Museum Tower, SOM, 2005: precast with deep windows; the shades are guesses
  "b-2601-mariposa-st": ["glass", 0xc9c8c3, 0x5a6970], // KQED, EHDD, 2021: white walls opened with glass; the shades are guesses
  "b-350-california-st": ["granite", 0xb9b3a8], // SOM, 1977: glass and stone, the shades guesses; what was saved from the building before it: walruses.ts
  "b-655-montgomery-st": ["glass", 0xc9c0b0, 0x55646d], // Montgomery-Washington Tower, 1983: pale stone, stepped glass corners: washingtonTower.ts
  "b-33-new-montgomery-st": ["granite", 0xb5a59b, 0x64767f], // 1986: polished granite and glass, the shade a guess; its clock tower: newMontgomery33.ts
  "b-415-natoma-st": ["glass", 0x2b3a57, 0x4f6478], // KPF, 2022: navy spandrels in the renderings; the shades are guesses
  "b-450-sutter-st": ["serrated", 0xb5a68c, 0x4b5052], // Pflueger, 1929: terra cotta in triangular bays, the shade a guess
  "b-22-battery-st": ["loft", 0x8a4636], // Postal Telegraph Building, Hobart, 1908: red brick, the shade a guess
  "b-654-mission-st": ["glass", 0xb9bfc2, 0x59656c], // SPUR, Pfau Long, 2009: glass behind aluminum louvers
  "b-388-market-st": ["granite", 0xa17b70, 0x4a4643], // SOM, 1987: red granite and flush windows; the shades are guesses
  "b-100-hooper-st": ["piers", 0x43484c, 0x59656c], // Pfau Long, 2018: dark panels and narrow windows in no order; the shades are guesses
  "b-100-the-embarcadero": ["loft", 0x8b4b3a], // Audiffred Building, 1889: brick over cast iron, under a mansard
  "b-295-bay-st": ["loft", 0x9a5743],
  "b-601-townsend-st": ["loft", 0xa3583f], // Baker & Hamilton, 1905: orange-red brick
  "b-135-townsend-st": ["loft", 0xd3d1cb], // 1911: scored stucco, repainted pale
  "b-525-20th-st": ["loft", 0x8f4e3b], // Union Iron Works machine shop, 1885: brick
  "b-433-california-st": ["palazzo", 0xcdc3ad], // Insurance Exchange, 1913: terracotta, the cream a guess
  "b-420-taylor-st": ["loft", 0xc9a295], // NBC's Radio City, 1942: pink walls, the shade a guess
  "b-755-sansome-st": ["loft", 0xb5ab99], // 1927, refaced in 1959: grey-buff concrete
  "b-727-sansome-st": ["loft", 0xb8986c], // 1906: buff brick
  "b-735-montgomery-st": ["loft", 0x9c978e], // 1924, refaced: grey stucco over a brick foot
  "b-111-sutter-st": ["palazzo", 0xcfc0a3], // Hunter-Dulin Building, 1927: sand-coloured terracotta
  "b-703-market-st": ["palazzo", 0xd6cbb4], // Central Tower, 1898 and 1938: painted stucco, the cream a guess
  "b-220-montgomery-st": ["palazzo", 0xc6b08c], // Mills Building, 1892: brick over marble, the buff a guess
  "b-300-montgomery-st": ["palazzo", 0xc9c4b7], // American National Bank, 1922 and 1941: pale terracotta over granite
  "b-1088-sansome-st": ["loft", 0xbcbbaf], // Bemis Bag Building, 1906: concrete painted sage and off-white
  "b-207-powell-st": ["palazzo", 0xcfc8b6], // William Mooser, 1906: cream, the shade a guess
  "b-660-3rd-st": ["loft", 0xa46c49], // William Koenig, about 1900: red brick
  "b-400-alabama-st": ["loft", 0xb5ada0], // two storeys of steel sash, the shade a guess
  "b-320-judah-st": ["loft", 0xdedbd3], // Doelger sales office, 1932 and 1940: white stucco
  "b-200-california-st": ["granite", 0xe0dccf], // Postmodern, 1989, its stones coated beige
  "b-274-brannan-st": ["loft", 0xdcd9d0], // Hawley Terminal, Ellison & Russell, 1924: white concrete
  "b-875-howard-st": ["granite", 0x565b5e], // painted concrete, dark grey to the street
  "b-945-market-st": ["granite", 0xd3d3cf], // white panels, and glass on Market
  "b-1863-mission-st": ["granite", 0x85858c], // grey panels and white frames, 2018 or later
  "b-360-spear-st": ["granite", 0xd8d6ce], // white painted concrete
  "b-631-howard-st": ["loft", 0xc9bb9d], // Volker Building, George Kelham, 1929: glazed brick, the buff a guess
  [TOWNSEND]: ["loft", 0xbb5d41],
  [BATTERY_WORKS]: ["loft", 0xd2cab9],
  [PLOW_WORKS]: ["loft", 0x9c5742],
  [SECOND]: ["loft", 0xa15d46],
  [MINNA]: ["loft", 0xe0d8c8],
  "b-100-larkin-st": ["granite", 0xc9c5ba], // Main Library, 1995: Sierra White granite
  "b-300-funston-ave": ["palazzo", 0xe2ddd0], // Internet Archive, Carl Werner, 1923: white classical church
  "b-1011-3rd-st": ["stucco", 0x876957], // The Canyon, MVRDV, 2023: red-brown panels, the shade a guess. See canyon.ts
  "b-1155-battery-st": ["ribbon", 0x8e4d3a, 0x2f3438], // Levi's Plaza, HOK, 1979-81: red brick
  "b-1160-battery-st": ["ribbon", 0x8e4d3a, 0x2f3438],
  "b-1265-battery-st": ["loft", 0x8a4a38], // the Italian Swiss Colony warehouse stood on this block: brick
  "b-1-letterman-dr": ["stucco", 0xd9d3c5], // Letterman Digital Arts Center, 2005: white walls like its neighbours'
  [MONADNOCK]: ["palazzo", 0xd2c5aa],
  [PHELAN]: ["palazzo", 0xdedace],
};

// Built up from their own drawings in officeDetail.ts.
const drawn = new Set([
  TOWNSEND, BATTERY_WORKS, PLOW_WORKS, SECOND, MINNA, MONADNOCK, PHELAN,
]);
export const isDrawn = (id: string) =>
  drawn.has(id) || foundrySquare.has(id) || thirdStreet.has(id);

/** Fronts known in detail and built in the round: see oldDesigns.ts. */
export const DRESSED = new Set([
  "b-300-toni-stone-xing", "b-1090-dr-maya-angelou-ln",
  "b-2-henry-adams-st", "b-101-townsend-st", "b-1355-market-st", "b-85-2nd-st", "b-665-3rd-st",
  "b-731-market-st", "b-475-brannan-st", "b-149-new-montgomery-st", "b-410-townsend-st",
  "b-500-3rd-st", BATTERY_WORKS, "b-400-montgomery-st", PLOW_WORKS, "b-77-geary-st",
  "b-650-townsend-st", "b-501-folsom-st", "b-128-king-st", "b-2300-harrison-st",
  "b-660-market-st", "b-582-market-st", "b-115-sansome-st", "b-564-market-st",
  "b-989-market-st",
  "b-100-larkin-st", "b-300-funston-ave",
  "b-123-townsend-st",
  "b-165-jessie-st",
  "b-444-de-haro-st", "b-560-20th-st", "b-580-20th-st",
  "b-340-bryant-st",
  "b-180-townsend-st",
  "b-139-townsend-st",
  "b-32-page-st",
  "b-270-brannan-st",
  "b-1111-8th-st",
  "b-27-south-park-st",
  "b-14-mint-plz",
  "b-645-harrison-st",
  "b-375-alabama-st",
  "b-717-california-st",
  "b-300-california-st",
  "b-98-battery-st",
  "b-144-townsend-st",
  "b-800-market-st",
  "b-350-rhode-island-st",
  "b-981-mission-st",
  "b-44-montgomery-st",
  "b-180-sansome-st",
  "b-3130-20th-st",
  "b-50-beale-st",
  "b-1-front-st",
  "b-41-decatur-st",
  "b-680-8th-st",
  "b-2505-mariposa-st",
  "b-438-treat-ave",
  "b-400-treat-ave",
  "b-340-kansas-st",
  "b-150-mississippi-st",
  "b-2445-16th-st",
  "b-999-brannan-st",
  "b-2122-bryant-st",
  "b-660-alabama-st",
  "b-396-treat-ave",
  "b-350-treat-ave",
  "b-255-potrero-ave",
  "b-150-sutter-st",
  "b-438-shotwell-st",
  "b-1-sutter-st",
  "b-1040-mariposa-st",
  "b-660-york-st",
  "b-79-new-montgomery-st",
  "b-450-alabama-st",
  "b-1300-bryant-st",
  "b-398-kansas-st",
  "b-290-division-st",
  "b-251-rhode-island-st",
  "b-135-mississippi-st",
  "b-660-mission-st",
  "b-649-mission-st",
  "b-611-mission-st",
  "b-639-howard-st",
  "b-612-howard-st",
  "b-604-mission-st",
  "b-88-stevenson-st",
  "b-430-california-st",
  "b-1-market-st",
  "b-3180-18th-st",
  "b-48-stockton-st",
  "b-457-bryant-st",
  "b-450-pacific-ave",
  "b-539-bryant-st",
  "b-100-potrero-ave",
  "b-555-de-haro-st",
  "b-2-harrison-st",
  "b-101-spear-st",
  "b-601-townsend-st",
  "b-185-berry-st",
  "b-135-townsend-st",
  "b-28-2nd-st",
  "b-525-20th-st",
  "b-433-california-st",
  "b-420-taylor-st",
  "b-pier-1", "b-pier-5",
  "b-1800-owens-st",
  "b-100-hooper-st",
  "b-100-the-embarcadero",
  "b-755-sansome-st",
  "b-727-sansome-st",
  "b-735-montgomery-st",
  "b-111-sutter-st",
  "b-703-market-st",
  "b-220-montgomery-st",
  "b-300-montgomery-st",
  "b-654-mission-st",
  "b-1088-sansome-st",
  "b-207-powell-st",
  "b-660-3rd-st",
  "b-400-alabama-st",
  "b-22-battery-st",
  "b-140-new-montgomery-st",
  "b-631-howard-st",
  "b-320-judah-st",
  "b-200-california-st",
  "b-274-brannan-st",
  "b-875-howard-st",
  "b-360-spear-st",
  "b-945-market-st",
  "b-575-market-st",
  "b-1863-mission-st",
  "b-505-brannan-st",
]);

function hash(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return (h ^ (h >>> 15)) >>> 0;
}

export function kindOf(year: number | undefined, structure: string, floors: number): Kind {
  // Not on the roll: public land and lots built on since, mostly glass.
  if (!year) return floors > 4 ? "glass" : "ribbon";
  if (structure === "D" && floors < 5) return "stucco";
  if (year < 1945) return floors > 7 ? "palazzo" : "loft";
  if (year < 1980) return floors > 12 ? (year < 1970 ? "frame" : "piers") : "ribbon";
  if (year < 2000) return floors > 8 ? "granite" : "ribbon";
  return "glass";
}

export function character(site: Pick<Site, "id" | "floors" | "built">): Character {
  const seed = hash(site.id);
  const [year, structure] = site.built ?? [undefined, ""];
  const [kind, wall, glass, base] = known[site.id] ?? [kindOf(year, structure, site.floors)];
  return {
    kind,
    wall: wall ?? walls[kind][seed % walls[kind].length],
    glass: glass ?? tints[kind][(seed >>> 8) % tints[kind].length],
    base,
  };
}
