import type { Profile } from "./fireworks";

const tau = 2 * Math.PI;
const { sin, cos, sqrt } = Math;
// Unit-radius paths shared by the catalog illustrations and the GPU show.
export function pattern(p: Profile, shot = 0) {
  const shape = p.burst_shape,
    main = p.primary_colors,
    accent = p.secondary_colors;
  const count = p.particle_count / (shape === "roman_candle" ? 5 : 1);
  let seed = 317 + shot;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  return Array.from({ length: count }, (_, i) => {
    const f = i / count,
      a = tau * f;
    let x = 0,
      y = 0,
      z = 0,
      dx = 0,
      dy = 0,
      tail = 0;
    let color = main[i % main.length],
      size = 0.095 + 0.105 * rand();
    const secondary = accent[i % accent.length];
    function ball(n: number, total: number, r: number) {
      const v = 1 - (2 * (n + 0.5)) / total,
        w = r * sqrt(1 - v * v);
      x = cos(n * 2.39996) * w;
      y = v * r;
      z = sin(n * 2.39996) * w;
    }
    switch (shape) {
      case "star": {
        const side = Math.floor(10 * f);
        for (let j = 0; j < 2; j++) {
          const k = side + j,
            r = (k % 2 ? 0.44 : 1) * (1 - Math.abs(10 * f - k));
          x += sin((k * tau) / 10) * r;
          y += cos((k * tau) / 10) * r;
        }
        z = (rand() - 0.5) * 0.17;
        if (i % 9 === 0) color = secondary;
        break;
      }
      case "heart": {
        const b = 1 - 0.085 * rand();
        x = sin(a) ** 3 * b;
        y =
          ((13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a) + 2.5) *
            b) /
          16;
        z = 0.15 * sin(11 * a);
        color = i % 9 === 0 ? secondary : i % 3 ? main[0] : main[1];
        break;
      }
      case "double_ring_snowflake": {
        if (f < 0.6) {
          const r = f < 0.3 ? 1 : 0.79;
          x = cos(a / 0.3) * r;
          y = sin(a / 0.3) * r;
          z = 0.1 * cos(a / 0.3);
        } else {
          const t = ((i % 6) * tau) / 6,
            h = (f - 0.6) * 1.8;
          const branch = (Math.floor(i / 6) % 3) - 1;
          const twig = branch * Math.max(0, h - 0.46) * 0.8;
          x = cos(t) * h - sin(t) * twig;
          y = sin(t) * h + cos(t) * twig;
          color = secondary;
        }
        size *= 0.74;
        break;
      }
      case "saturn": {
        if (f < 0.5) {
          ball(i, count / 2, 0.32 * sqrt(rand()));
          color = secondary;
          size *= 0.77;
        } else {
          const u = cos(a * 2) * (0.88 + 0.12 * rand()),
            v = sin(a * 2) * 0.35;
          x = 0.91 * u - 0.414 * v;
          y = 0.414 * u + 0.91 * v;
          z = 0.83 * sin(a * 2);
          color = i % 11 === 0 ? main[2] : main[Number(z < 0)];
        }
        break;
      }
      case "crossette": {
        const n = Math.floor(i / 48),
          angle = (tau * n) / 12;
        const r = n % 2 ? 0.72 : 0.37;
        x = r * cos(angle);
        y = r * sin(angle);
        z = 0.22 * sin(angle * 3);
        dx = 0.215 * cos(((i % 4) * tau) / 4);
        dy = 0.215 * sin(((i % 4) * tau) / 4);
        tail = Math.floor((i % 48) / 4) / 12;
        color = main[n % 2];
        break;
      }
      case "golden_palm":
      case "kamuro":
      case "willow": {
        const palm = shape === "golden_palm",
          crown = shape === "kamuro";
        const length = palm ? 84 : crown ? 24 : 15,
          n = Math.floor(i / length);
        const t = palm ? (n * tau) / 10 : n * 2.39996;
        const r = palm ? 1 : 0.35 + (0.65 * ((n * 17) % 31)) / 30;
        x = r * cos(t);
        z = r * sin(t);
        y = (palm ? 1.42 : crown ? 1.19 : 0.88) - 0.55 * r + 0.24 * sin(n * 7);
        tail = (i % length) / length;
        if (palm) {
          x += (rand() - 0.5) * 0.045;
          y += (rand() - 0.5) * 0.042;
          size *= 1.35;
        }
        if (i % 6 === 0) color = secondary;
        break;
      }
      case "grand_chrysanthemum": {
        const n = Math.floor(i / 8);
        ball(n, count / 8, 1 - (n % 4) * 0.137);
        color = main[n % main.length];
        tail = (i % 8) / 8;
        break;
      }
      case "roman_candle":
      case "peony":
      case "strobe_glitter": {
        ball(
          i,
          count,
          shape === "peony" ? 0.82 + 0.18 * rand() : Math.cbrt(rand()),
        );
        if (shape === "roman_candle") color = main[shot];
        if (i % 5 === 0 || (shape === "strobe_glitter" && i % 2 === 0))
          color = secondary;
        tail = rand();
        break;
      }
      default:
        throw Error("Forma desconocida");
    }
    if (
      shape === "star" ||
      shape === "heart" ||
      shape === "saturn" ||
      shape === "double_ring_snowflake"
    )
      tail = rand();
    return { x, y, z, dx, dy, tail, color, secondary, size, phase: rand() };
  });
}
