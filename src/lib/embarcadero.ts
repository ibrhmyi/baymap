import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { noise } from "./masonry";
import { slab } from "./parkKit";
import { palm } from "./planting";
import { streetcar } from "./streetcar";

/**
 * The Embarcadero from Pier 5 to South Beach: the palms down its middle and the
 * historic streetcars. From OpenStreetMap: each palm and platform that no other
 * model has, how high two of the platforms are, and the tracks that the cars
 * stand on. Guessed: the size of each palm, that a car is at these two places,
 * and all of the cars but their type, the streamlined American one.
 */
export const embarcadero: typeof LANDMARK_BUILDERS = [
  ...["Pier 1", "the Ferry Building", "Howard Street", "Harrison Street", "Bryant Street", "Brannan Street"].map((place, i): (typeof LANDMARK_BUILDERS)[number] => [`Embarcadero palms at ${place}`, (g) => palms(g, i)]),
  ...["the Ferry Building", "Folsom Street"].map((place, i): (typeof LANDMARK_BUILDERS)[number] => [`Streetcar at ${place}`, (g) => stop(g, i)]),
];

const PALMS: Point[][] = [
  [[-427.8, 761.4], [-437.5, 756], [-409.7, 736.1], [-419.2, 729.3], [-392.6, 712.4], [-402.8, 704.2], [-379.7, 692.4], [-360.9, 670], [-336.5, 606.7], [-349, 597.5], [-328.8, 594.6], [-340.9, 587.2], [-321.8, 584], [-333.6, 575], [-314.1, 573.7], [-326.3, 565], [-305.4, 563.5], [-320, 555.9], [-309, 539.1], [-312.9, 527.3], [-308.2, 519.3]],
  [[-281.2, 425.6], [-288.4, 418.5], [-293.5, 413.2], [-282.7, 411.3], [-287.8, 406.7], [-269.1, 397.2], [-274.3, 393.5], [-262.6, 390.2], [-267.3, 385.9], [-136.9, 369.4], [-128.1, 359.1], [-180.2, 357.1], [-118.9, 348.7], [-110.1, 338.5], [-101, 327.7]],
  [[-68.1, 289.1], [-74.6, 282.1], [-50.2, 269.4], [-57.3, 262.3], [-31.8, 250.5], [-39.6, 243.9], [-13.1, 230.4], [-20.8, 223.5], [4, 211], [-1.9, 203.6], [23.5, 190.4]],
  [[199.8, -102.7], [229, -110.1], [218.4, -120.2], [272.5, -187.4], [296, -202.6], [282.8, -208], [304.5, -228.2], [290.2, -231.4], [316.7, -283.9], [303.3, -287], [321.1, -309.5], [308.4, -312.2]],
  [[326.8, -341.1], [328.6, -372.7], [329.5, -403.6], [310.1, -464.6], [308.9, -494.5], [306.8, -523.2], [305.1, -550.5], [303.2, -578], [318.1, -581.1], [300.4, -610], [316.6, -610.3], [314.3, -637.5], [313.6, -659.4]],
  [[293.6, -726.2], [291.6, -753.4], [290.1, -780.8], [304.1, -781.9], [288.6, -808.8], [284.4, -872.3], [297.5, -873.3]],
];
/** Where a car stands, and a point further up its track. */
const CARS: [Point, Point, RGB, RGB][] = [
  [[-204.1, 438], [-191.4, 420.5], [0.46, 0.09, 0.06], [0.56, 0.4, 0.2]],
  [[41, 128], [32.5, 157.2], [0.13, 0.22, 0.36], [0.54, 0.52, 0.45]],
];
/** The palms beside each platform, its outline and its height: two are level with the floor of the light rail, 2 feet 10 inches up. */
const PLATFORMS: [number, Point[], number][] = [
  [0, [[-357.2, 659.3], [-358.5, 658.4], [-371.6, 677.3], [-369.1, 679], [-356, 660.1]], 0.34],
  [0, [[-337.1, 613.4], [-335.9, 614.2], [-320.7, 593.1], [-323.1, 591.3], [-338.3, 612.5]], 0.34],
  [3, [[159.3, -47.1], [156.1, -50.3], [232.8, -127.7], [236, -124.5]], 0.86],
  [5, [[293, -824.4], [297.6, -824.6], [303.6, -727.8], [299.1, -727.5]], 0.86],
];
const site = (g: GeoBuilder) => g.frame(-122.3915, 37.791, 0);

function palms(g: GeoBuilder, group: number) {
  const f = site(g);
  PALMS[group].forEach((at, i) => palm(g, f, at, i + group * 40, 0, 0.9 + 0.25 * noise(i, group + 2)));
  for (const [near, ring, high] of PLATFORMS) if (near === group) slab(g, f, ring, () => 0, high, [0.37, 0.36, 0.34], 9);
}

function stop(g: GeoBuilder, i: number) {
  const [[x, y], [u, v], lower, upper] = CARS[i];
  streetcar(g, g.frame(...g.lngLatAt(site(g), x, y), (Math.atan2(v - y, u - x) * 180) / Math.PI), lower, upper);
}
