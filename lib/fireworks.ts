import profiles from "@/public/assets/data/fireworks_manifest.json";

export const targetMs = Date.parse("2027-01-01T00:00:00-06:00");
export const catalog = profiles;
export type Profile = (typeof catalog)[number];
export type Input = { name: string; fireworkId: string };
export type PublicFirework = Input & {
  id: string;
  x: number;
  z: number;
  ring: number;
  rotationY: number;
};
const lookup = new Map(catalog.map((p) => [p.id, p]));
export function profile(id: string) {
  return lookup.get(id)!;
}
export function height(id: string) {
  const p = profile(id);
  return p.dimensions_m.height * p.display_scale;
}
export function cleanName(value: unknown) {
  if (typeof value !== "string") return null;
  const clean = value
    .replace(/[<>\p{Cc}\p{Cf}]/gu, "")
    .normalize("NFC")
    .trim();
  return clean && [...clean].length <= 28 ? clean : null;
}
export function validate(value: unknown): Input | null {
  if (!value || typeof value !== "object") return null;
  const { name, fireworkId } = value as Input;
  const clean = cleanName(name);
  return clean && lookup.has(fireworkId) ? { name: clean, fireworkId } : null;
}
export const signZ = -6.25;
const radii = new Map(
  catalog.map(({ id, footprint_m: d }) => [
    id,
    Math.hypot(d.width, d.depth) / 2 + 0.026,
  ]),
);
// Walk each ring in order. Circumscribed disks stay disjoint at any yaw.
// Check the previous ring too, since large racks can span more than one row.
export function place(entries: PublicFirework[], id: string) {
  const radius = radii.get(id)!;
  const last = entries.at(-1);
  const turn = 2 * Math.PI;
  let ring = last?.ring ?? 0;
  const nearby = entries.filter((g) => g.ring >= ring - 1);
  for (; ; ring++) {
    const r = 1.73 + ring * 0.75;
    const offset = ring * 2.4;
    let angle = 0;
    if (last?.ring === ring) {
      const raw = Math.atan2(last.x, last.z) - offset;
      angle =
        (((raw % turn) + turn + 1e-8) % turn) +
        2 * Math.asin((radius + radii.get(last.fireworkId)!) / (2 * r));
    }
    for (; angle < turn; angle += 0.055 / r) {
      const theta = angle + offset,
        x = r * Math.sin(theta),
        z = r * Math.cos(theta);
      if (Math.abs(z - signZ) < radius + 0.38 && Math.abs(x) < 3.5 + radius)
        continue;
      if (Math.abs(r - 7.4) < radius + 0.25) continue;
      if (
        nearby.some(
          (g) =>
            Math.hypot(x - g.x, z - g.z) < radius + radii.get(g.fireworkId)!,
        )
      )
        continue;
      return {
        x,
        z,
        ring,
        rotationY: theta + 0.13 * Math.sin(entries.length * 13.8),
      };
    }
  }
}
const names =
  "Sofía Mateo Valentina Diego Camila Cristian Lucía Andrés Marisol Rodrigo Ximena Gabriel Fátima Carlos Daniela José Gabriela Fernando Alejandra Óscar Valeria Mauricio Elena Kevin Alejandra Joaquín Patricia Mario Ana Raúl Claudia Javier Natalia Edwin Isabel David Carmen Francisco Estefanía Walter Paola Ángel Karla Antonio Adriana Miguel Andrea Salvador Rocío Luis".split(
    " ",
  );
export function preview(n: number) {
  const list: PublicFirework[] = [];
  for (let i = 0; i < n; i++) {
    const fireworkId = catalog[(i * 5 + 2) % catalog.length].id;
    list.push({
      id: "demo-" + i,
      name:
        names[i % names.length] +
        (i >= names.length
          ? " " + String.fromCharCode(65 + (i % 26)) + "."
          : ""),
      fireworkId,
      ...place(list, fireworkId),
    });
  }
  return list;
}
