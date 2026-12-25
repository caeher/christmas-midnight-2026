import manifest from "@/public/assets/textures/designs/designs_manifest.json";
import profiles from "@/public/assets/data/fireworks_manifest.json";

export const targetMs = Date.parse("2026-12-25T00:00:00-06:00");
export const sizes = ["xs", "sm", "md", "lg", "xl"] as const;
export type Size = (typeof sizes)[number];
export const designs = manifest.designs;
export const fireworks = profiles.map((p, i) => ({
  ...p,
  url: p.glb.replace("exports/", "/assets/models/fireworks/"),
  label: [
    "Estrella",
    "Peonía",
    "Sauce Dorado",
    "Doble Anillo",
    "Gran Crisantemo",
  ][i],
}));
export type Input = { name: string; size: Size; designId: string };
export type PublicGift = Input & {
  id: string;
  x: number;
  z: number;
  rotationY: number;
  ring: number;
};
export function validate(value: unknown): Input | null {
  if (!value || typeof value !== "object") return null;
  const { name, size, designId } = value as Input;
  if (
    typeof name !== "string" ||
    !sizes.includes(size) ||
    !designs.some((d) => d.id === designId)
  )
    return null;
  const clean = name
    .normalize("NFC")
    .replace(/[<>\p{Cc}\p{Cf}]/gu, "")
    .trim();
  if (!clean || [...clean].length > 28) return null;
  return { name: clean, size, designId };
}
export function dimensions(s: Size) {
  return fireworks[sizes.indexOf(s)].fits_gift_box_m;
}
function halfAngle(s: Size, r: number) {
  const { width, depth } = dimensions(s);
  return Math.asin((Math.hypot(width, depth) / 2 + 0.015) / r);
}
// Reserve a disjoint angular sector containing each rotated box's bounding circle.
// Radial spacing exceeds the largest diagonal, including between adjacent rings.
export function place(gifts: PublicGift[], size: Size) {
  const last = gifts[gifts.length - 1];
  let ring = last?.ring ?? 0;
  let r = 1.56 + ring * 0.82;
  let angle = 0;
  if (last) {
    const offset = ring * 2.4;
    const raw = Math.atan2(last.x, last.z) - offset;
    const prev = ((raw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const first = gifts.find((g) => g.ring === ring)!;
    angle =
      (last === first ? 0 : prev) +
      halfAngle(last.size, r) +
      halfAngle(size, r);
    if (angle + halfAngle(size, r) + halfAngle(first.size, r) > 2 * Math.PI) {
      ring++;
      r += 0.82;
      angle = 0;
    }
  }
  angle += ring * 2.4;
  return {
    x: r * Math.sin(angle),
    z: r * Math.cos(angle),
    ring,
    rotationY: angle + 0.18 * Math.sin(13.8 * gifts.length),
  };
}
const names =
  "Sofía Mateo Valentina Diego Camila Cristian Lucía Andrés Marisol Rodrigo Ximena Gabriel Fátima Carlos Daniela José Gabriela Fernando Alejandra Óscar Valeria Mauricio Elena Kevin Alejandra Joaquín Patricia Mario Ana Raúl Claudia Javier Natalia Edwin Isabel David Carmen Francisco Estefanía Walter Paola Ángel Karla Antonio Adriana Miguel Andrea Salvador Rocío Luis".split(
    " ",
  );
export function preview(n: number) {
  const list: PublicGift[] = [];
  for (let i = 0; i < n; i++) {
    const size = sizes[(i * 3 + 2 + Math.floor(i / 10)) % 5];
    list.push({
      id: "demo-" + i,
      name:
        names[i % names.length] +
        (i >= names.length
          ? " " + String.fromCharCode(65 + (i % 26)) + "."
          : ""),
      size,
      designId: designs[i % 10].id,
      ...place(list, size),
    });
  }
  return list;
}
