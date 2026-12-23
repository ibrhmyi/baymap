import type { Map as CityMap } from "maplibre-gl";

// Count MapLibre renders during a fixed camera move on an idle, warmed map.
export function benchmark(map: CityMap, report: (value: string) => void) {
  let frames = 0;
  let start = 0;
  const render = () => {
    frames++;
  };
  const done = () => {
    map.off("render", render);
    const elapsed = performance.now() - start;
    report(
      elapsed < 4900
        ? "Interrupted · Reload to retry"
        : ((frames * 1000) / elapsed).toFixed(1) +
            " fps · " +
            frames +
            " frames · " +
            (elapsed / 1000).toFixed(1) +
            " s",
    );
  };
  const begin = () => {
    start = performance.now();
    report("Measuring map frame rate…");
    map.on("render", render);
    map.once("moveend", done);
    map.easeTo({
      center: [-122.402, 37.79],
      bearing: 8,
      duration: 5000,
      essential: true,
      easing: (t) => t,
    });
  };
  report("Waiting for map tiles…");
  map.once("idle", begin);
  map.triggerRepaint();
  return () => {
    map.off("idle", begin);
    map.off("render", render);
    map.off("moveend", done);
  };
}
