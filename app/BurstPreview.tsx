import { useEffect, useRef } from "react";
import { catalog } from "@/lib/fireworks";
import { pattern } from "@/lib/patterns";

export default function BurstPreview({ index }: { index: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    const p = catalog[index],
      roman = p.burst_shape === "roman_candle";
    c.clearRect(0, 0, 160, 120);
    c.globalCompositeOperation = "lighter";
    const arch = ["willow", "golden_palm", "kamuro"].includes(p.burst_shape);
    pattern(p).forEach(({ x, y, dx, dy, color, tail, phase }, i) => {
      const age = 0.64 - tail * p.trail_length * 0.43;
      const spread = arch ? 1 - (1 - age) ** 2.6 : 1;
      let u = 80 + 52 * (x * spread + dx * (1 - tail));
      let v =
        60 -
        52 *
          (y * spread +
            dy * (1 - tail) -
            (arch ? p.gravity * age ** 2 - 0.12 : 0));
      if (roman) {
        u = 80 + 30 * ((i % 5) - 2) + x * 15;
        v = 30 + Math.abs((i % 5) - 2) * 22 - y * 16;
        color = p.primary_colors[i % 5];
      }
      c.fillStyle = c.shadowColor = color;
      c.globalAlpha = 0.32 + phase * 0.55;
      c.shadowBlur = 5;
      c.beginPath();
      c.arc(u, v, 1 + phase * 1.24, 0, Math.PI * 2);
      c.fill();
    });
  }, [index]);
  return <canvas ref={ref} width={160} height={120} aria-hidden />;
}
