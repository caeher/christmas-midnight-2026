import * as T from "three";
import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { signZ } from "@/lib/fireworks";
import { elapsed, type Show } from "@/lib/show";
import { glow } from "./art";

const glyphs = {
  2: [
    "0011111100",
    "0111111110",
    "1110000111",
    "1100000011",
    "0000000011",
    "0000000111",
    "0000001110",
    "0000111100",
    "0011110000",
    "0111000000",
    "1110000000",
    "1100000000",
    "1111111111",
    "1111111111",
  ],
  0: [
    "0011111100",
    "0111111110",
    "1110000111",
    ...Array<string>(8).fill("1100000011"),
    "1110000111",
    "0111111110",
    "0011111100",
  ],
  7: [
    "1111111111",
    "1111111111",
    "0000000111",
    "0000000110",
    "0000001110",
    "0000001100",
    "0000011100",
    "0000011000",
    "0000111000",
    "0000110000",
    "0001110000",
    "0001100000",
    "0011100000",
    "0011100000",
  ],
};
function marquee() {
  const group = new T.Group();
  const dark = new T.MeshStandardMaterial({
    color: 0x232439,
    roughness: 0.39,
    metalness: 0.52,
  });
  const trim = new T.MeshStandardMaterial({
    color: 0xf6bc69,
    roughness: 0.31,
    metalness: 0.55,
  });
  const faces = new T.MeshStandardMaterial({
    color: 0x100f1c,
    roughness: 0.65,
  });
  const bars = new Map<T.Material, T.Matrix4[]>();
  function bar(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat = dark,
    tilt = 0,
  ) {
    if (!bars.has(mat)) bars.set(mat, []);
    bars.get(mat)!.push(
      new T.Matrix4()
        .makeRotationZ(tilt)
        .scale(new T.Vector3(w, h, d))
        .setPosition(x, y, z),
    );
  }
  for (const side of [-1, 1]) {
    const x = side * 2.76;
    bar(x, 0.07, 0, 0.55, 0.14, 0.7);
    bar(x, 0.19, 0, 0.36, 0.1, 0.44, trim);
    for (const s of [-1, 1]) bar(x + s * 0.115, 1.57, 0, 0.08, 3.14, 0.165);
    for (let j = 0; j < 8; j++)
      bar(
        x,
        0.39 + j * 0.35,
        0,
        0.052,
        0.428,
        0.078,
        dark,
        j % 2 ? 0.57 : -0.57,
      );
  }
  bar(0, 3.08, 0, 6.26, 0.14, 0.24);
  bar(0, 3.05, 0.126, 6.29, 0.032, 0.016, trim);
  const points: T.Vector3[] = [];
  ([2, 0, 2, 7] as const).forEach((key, i) => {
    const x = 1.54 * (i - 1.5);
    bar(x, 4.02, 0, 1.51, 1.86, 0.19);
    bar(x, 4.02, 0.102, 1.465, 1.81, 0.03, trim);
    bar(x, 4.02, 0.128, 1.427, 1.765, 0.027, faces);
    glyphs[key].forEach((row, j) =>
      [...row].forEach((on, k) => {
        if (on === "1")
          points.push(
            new T.Vector3(
              x + (k - 4.5) * 0.124,
              4.02 + 0.115 * (6.5 - j),
              0.173,
            ),
          );
      }),
    );
  });
  const cube = new T.BoxGeometry();
  for (const [mat, items] of bars) {
    const mesh = new T.InstancedMesh(cube, mat, items.length);
    items.forEach((v, i) => mesh.setMatrixAt(i, v));
    group.add(mesh);
  }
  const bulbs = new T.InstancedMesh(
    new T.SphereGeometry(0.048, 10, 6),
    new T.MeshBasicMaterial({ toneMapped: false }),
    points.length,
  );
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(0.46, 0.46),
    new T.MeshBasicMaterial({
      map: glow(),
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
    points.length,
  );
  const matrix = new T.Matrix4();
  points.forEach((v, i) => {
    bulbs.setMatrixAt(i, matrix.makeTranslation(v.x, v.y, v.z));
    halos.setMatrixAt(i, matrix.makeTranslation(v.x, v.y, 0.224));
  });
  group.add(bulbs, halos);
  const gold = new T.Color("#FFD166"),
    white = new T.Color("#FFF5D6"),
    c = new T.Color();
  function tick(t: number, live: boolean) {
    const pulse = 0.5 + 0.5 * Math.sin(6 * t);
    halos.material.opacity = live ? 0.58 + 0.32 * pulse : 0.38;
    points.forEach(({ x, y }, i) => {
      const wave = 0.5 + 0.5 * Math.sin(x * 2 + y - t * (live ? 5 : 1.65));
      const sparkle = Math.pow(
        0.5 + 0.5 * Math.sin(i * 47 + t * (live ? 11 : 2)),
        12,
      );
      c.copy(gold).lerp(white, wave ** 3);
      if (live && wave < 0.48)
        c.setHSL((t * 0.19 + x * 0.135 + 1) % 1, 0.95, 0.6 + wave * 0.5);
      c.multiplyScalar((live ? 1.15 + pulse * 0.41 : 0.88) + sparkle * 0.6);
      bulbs.setColorAt(i, c);
      halos.setColorAt(i, c);
    });
    bulbs.instanceColor!.needsUpdate = halos.instanceColor!.needsUpdate = true;
  }
  tick(0, false);
  return { group, tick };
}
export default function LedSign2027({ show }: { show: Show | null }) {
  const sign = useMemo(marquee, []);
  useFrame(({ clock }) =>
    sign.tick(show ? elapsed(show) : clock.elapsedTime, !!show),
  );
  return <primitive object={sign.group} position={[0, 0, signZ]} />;
}
