const IN_MS = 180;

/**
 * Eases the light under the pointer: one building brightens while the one
 * just left fades. `repaint` is asked for frames only while something moves.
 */
export function glow<T>(repaint: () => void) {
  let lights: { on: T; from: number; to: number; at: number }[] = [];
  const level = (l: (typeof lights)[number], now: number) => {
    const t = Math.min(1, (now - l.at) / IN_MS);
    return l.from + (l.to - l.from) * (1 - (1 - t) ** 3);
  };
  return {
    set(on: T | undefined, now = performance.now()) {
      const known = lights.some((l) => l.on === on);
      const next = lights.map((l) =>
        l.to === Number(l.on === on)
          ? l
          : { on: l.on, from: level(l, now), to: Number(l.on === on), at: now },
      );
      if (on !== undefined && !known) next.push({ on, from: 0, to: 1, at: now });
      // A quick sweep over the skyline leaves only the latest fading.
      lights = next.slice(-2);
      repaint();
    },
    /** What is lit in this frame, and how brightly (0–1). */
    now(now = performance.now()) {
      lights = lights.filter((l) => l.to || now - l.at < IN_MS);
      if (lights.some((l) => now - l.at < IN_MS)) repaint();
      return lights.map((l) => ({ on: l.on, level: level(l, now) }));
    },
  };
}
