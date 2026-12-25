import type { PublicGift } from "./gifts";
export type View = {
  mode: "Plaza" | "Cielo" | "Mi regalo" | "Show";
  focus?: PublicGift;
};
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export function schedule(gifts: PublicGift[], start: number) {
  const span = Math.min(19, (gifts.length - 1) * 0.52);
  const times = gifts.map((_, i) => {
    const f = i / Math.max(1, gifts.length - 1);
    return span * (1.24 * f - 0.24 * f * f);
  });
  const launch = span + 1.5;
  const logo2Launch = launch + 5.8;
  return {
    gifts,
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