import type { PublicFirework } from "./fireworks";
export type View = {
  mode: "Plaza" | "Cielo" | "Mi fuego" | "Show";
  focus?: PublicFirework;
};
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export function schedule(fireworks: PublicFirework[], start: number) {
  // Spread consecutive shots across the skyline while preserving the actual
  // launch coordinates. Keep times indexed by the original roster.
  const count = fireworks.length;
  const order = fireworks
    .map((g, i) => ({ x: g.x, i }))
    .sort((a, b) => a.x - b.x);
  const ranks = order
    .map((_, j) => j)
    .sort((a, b) => ((a * 0.61803398875) % 1) - ((b * 0.61803398875) % 1));
  const span =
    Math.max(0, count - 1) * Math.max(0.39, 1.15 / (1 + count * 0.022));
  const times = new Array<number>(count);
  ranks.forEach((rank, i) => {
    const f = i / Math.max(1, count - 1);
    times[order[rank].i] = span * (1.16 * f - 0.16 * f * f);
  });
  const launch = span + 5.35;
  const logo2Launch = launch + 5.8;
  return {
    fireworks,
    start,
    times,
    launch,
    logo: launch + 1.42,
    logo2Launch,
    logo2: logo2Launch + 1.42,
    end: logo2Launch + 9.2,
  };
}
export type Show = ReturnType<typeof schedule>;
export const elapsed = (s: Show) => (performance.now() - s.start) / 1000;
declare global {
  interface Window {
    __triggerMidnightShow?: () => void;
    __getShowState?: () => Record<string, unknown>;
  }
}
