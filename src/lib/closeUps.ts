import type { Map as CityMap } from "maplibre-gl";
import { cityIcons } from "./cityIcons";
import type { GeoBuilder, LANDMARK_BUILDERS } from "./landmarks3d";

/**
 * Models that load as they come into view near street level: a corner, the
 * corner across from it and the height of the box they fill, the zoom they
 * appear from, the model, and the distant outline it takes the place of.
 * The map reads this list only once it is close, so that an entry here costs
 * the first load nothing.
 */
type Models = typeof LANDMARK_BUILDERS;
export type CloseUp = [number, number, number, number, number, number, () => Promise<Models>, string?];
const closest: CloseUp[] = [
  [-122.4201, 37.7808, -122.4151, 37.7784, 100, 15, async () => (await import("./civicCenter")).civicCenter, "Civic outline"],
  [-122.4015, 37.7865, -122.3997, 37.785, 100, 15, async () => (await import("./sfmoma")).sfmoma, "Museum outline"],
  [-122.3913, 37.7798, -122.3877, 37.7773, 60, 15, async () => (await import("./ballpark")).ballpark, "Ballpark outline"],
  [-122.3945, 37.7966, -122.3923, 37.7945, 83, 15, async () => (await import("./ferryBuilding")).ferryBuilding, "Ferry Building"],
  [-122.4043, 37.7926, -122.4032, 37.7918, 30, 15, async () => (await import("./gianniniPlaza")).gianniniPlaza],
  [-122.4009, 37.7928, -122.4, 37.7923, 220, 14.5, async () => (await import("./californiaCenter")).californiaCenter],
  [-122.3957, 37.7901, -122.3948, 37.7894, 245, 15, async () => (await import("./fremont181")).fremont181, "181 Fremont"],
  [-122.4032, 37.7956, -122.4024, 37.7948, 40, 15, async () => (await import("./transamericaPlaza")).transamericaPlaza],
  [-122.4026, 37.7956, -122.4019, 37.7948, 40, 15, async () => (await import("./redwoodPark")).redwoodPark],
  [-122.3974, 37.7902, -122.3964, 37.7894, 326, 15, async () => (await import("./salesforceTower")).salesforceTower],
  [-122.3912, 37.7925, -122.3888, 37.7901, 25, 14.5, async () => (await import("./rinconPark")).rinconPark],
  [-122.3898, 37.7701, -122.3848, 37.7665, 14, 15, async () => (await import("./bayfrontPark")).bayfrontPark],
  [-122.3878, 37.782, -122.3842, 37.7779, 20, 15, async () => (await import("./southBeachHarbor")).southBeachHarbor],
  [-122.3918, 37.7785, -122.3885, 37.7764, 26, 15, async () => (await import("./bascule")).bascule],
  [-122.3918, 37.7785, -122.3885, 37.7764, 14, 15, async () => (await import("./willieMaysPlaza")).willieMaysPlaza],
  [-122.3988, 37.7906, -122.3951, 37.7876, 35, 14.5, async () => (await import("./salesforcePark")).salesforcePark],
  [-122.3988, 37.788, -122.3956, 37.7859, 50, 15, async () => (await import("./busBridge")).busBridge],
  // What stands around the glass offices from Mission Street south.
  [-122.4005, 37.7915, -122.386, 37.7645, 140, 15, async () => (await import("./glassOffices")).glassOffices],
  [-122.3961, 37.7854, -122.3952, 37.7848, 20, 15, async () => (await import("./marathonPlaza")).marathonPlaza],
  [-122.3945, 37.7922, -122.3937, 37.7915, 14, 15, async () => (await import("./pyramidPlaza")).pyramidPlaza],
  [-122.3983, 37.7893, -122.3975, 37.7887, 24, 15, async () => (await import("./sunTerrace")).sunTerrace],
  [-122.4004, 37.7893, -122.3999, 37.7889, 16, 15, async () => (await import("./greenHouse")).greenHouse],
  [-122.38910, 37.77608, -122.38825, 37.77546, 69, 15.7, async () => (await import("./visaTerraces")).visaTerraces],
  [-122.38986, 37.77536, -122.38900, 37.77462, 36, 15.7, async () => (await import("./layersTerraces")).layersTerraces],
  [-122.38988, 37.77617, -122.38914, 37.77543, 77, 15, async () => (await import("./canyon")).canyon],
  [-122.38896, 37.77540, -122.38825, 37.77495, 78, 15, async () => (await import("./verde")).verde],
  [-122.38987, 37.77668, -122.38712, 37.77594, 14, 15, async () => (await import("./chinaBasinPark")).chinaBasinPark],
  [-122.41608, 37.77796, -122.41545, 37.77728, 10, 15, async () => (await import("./dolby")).dolby],
  [-122.3932, 37.7677, -122.3915, 37.7669, 62, 15, async () => (await import("./genentechHall")).genentechHall],
  [-122.3948, 37.7908, -122.3939, 37.7901, 185, 14.6, async () => (await import("./parkTower")).parkTower],
  [-122.3998, 37.796, -122.3987, 37.7952, 122, 14.6, async () => (await import("./maritimePlaza")).maritimePlaza],
  [-122.4037, 37.7897, -122.4021, 37.789, 156, 14.6, async () => (await import("./oneMontgomery")).oneMontgomery],
  [-122.3917, 37.7914, -122.3902, 37.7902, 12, 14.6, async () => (await import("./gapBase")).gapBase],
  [-122.40065, 37.79124, -122.39958, 37.7902, 97, 14.6, async () => (await import("./crownZellerbach")).crownZellerbach],
  [-122.40624, 37.78184, -122.40518, 37.78098, 134, 14.6, async () => (await import("./natoma415")).natoma415],
  [-122.41013, 37.76301, -122.40932, 37.76221, 21, 14.6, async () => (await import("./kqed")).kqed],
  [-122.40065, 37.79335, -122.40052, 37.7933, 7, 15.4, async () => (await import("./walruses")).walruses],
  [-122.40388, 37.79546, -122.40333, 37.79503, 94, 14.6, async () => (await import("./washingtonTower")).washingtonTower],
  [-122.40152, 37.7885, -122.40138, 37.78838, 122, 14.6, async () => (await import("./newMontgomery33")).newMontgomery33],
  [-122.40813, 37.78988, -122.40757, 37.78937, 98, 14.6, async () => (await import("./sutter450")).sutter450],
  [-122.40175, 37.78662, -122.401, 37.78592, 138, 14.6, async () => (await import("./museumTower")).museumTower],
  [-122.3985, 37.79247, -122.39768, 37.792, 110, 14.6, async () => (await import("./market388")).market388],
  [-122.39995, 37.76945, -122.3984, 37.76815, 14, 15.5, async () => (await import("./hooperAlley")).hooperAlley],
  [-122.4027, 37.7908, -122.4022, 37.7901, 124, 14.6, async () => (await import("./montgomery101")).montgomery101],
  [-122.3956, 37.7917, -122.3942, 37.7907, 22, 15, async () => (await import("./mission201")).mission201],
  [-122.3973, 37.7896, -122.3944, 37.7876, 40, 15, async () => (await import("./foundryTerraces")).foundryTerraces],
  [-122.4019, 37.7912, -122.4007, 37.7905, 104, 14.6, async () => (await import("./standardOil")).standardOil],
  [-122.3927, 37.7904, -122.3922, 37.79, 11, 15, async () => (await import("./main221")).main221],
  [-122.4012, 37.7877, -122.4006, 37.7872, 9, 15, async () => (await import("./newMontgomery90")).newMontgomery90],
  [-122.3954, 37.7904, -122.3943, 37.7896, 14, 15, async () => (await import("./fremont199")).fremont199],
  [-122.3971, 37.7912, -122.3963, 37.7906, 17, 15, async () => (await import("./mission350")).mission350],
  [-122.3990, 37.7850, -122.3980, 37.7842, 17, 15, async () => (await import("./folsom680")).folsom680],
  [-122.4017, 37.7936, -122.4012, 37.793, 25, 15, async () => (await import("./bankOfCalifornia")).bankOfCalifornia],
  [-122.4116, 37.7678, -122.4107, 37.7673, 8, 15, async () => (await import("./hammsBuilding")).hammsBuilding],
  [-122.4065, 37.796, -122.3945, 37.788, 180, 15, async () => (await import("./financialDistrict")).financialDistrict],
  [-122.4061, 37.8026, -122.4055, 37.8022, 160, 15, async () => (await import("./northWaterfront")).coitTower, "Coit Tower"],
  [-122.3995, 37.803, -122.396, 37.8006, 20, 15, async () => (await import("./northWaterfront")).exploratorium, "Exploratorium"],
  [-122.3892, 37.7691, -122.3859, 37.767, 75, 15, async () => (await import("./thriveCity")).thriveCity, "Arena outline"],
];

export const closeUps = (builder: GeoBuilder, replaceOutline: (name: string, models: Models) => Models) =>
  [...closest, ...cityIcons].map(([west, north, east, south, high, zoom, load, outline]) => ({
    min: builder.merc(west, north, 0),
    max: builder.merc(east, south, high),
    nearby: (map: CityMap) => map.getZoom() >= zoom,
    load: async () => (outline ? replaceOutline(outline, await load()) : load()),
    requested: false,
  }));
