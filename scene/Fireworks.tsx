import * as T from "three";
import { useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { dimensions, fireworks, sizes } from "@/lib/gifts";
import { type Show, clamp, elapsed } from "@/lib/show";
import { sound } from "@/lib/sfx";
import dots from "@/public/assets/data/ailabs_logo_dots.json";
import usecromaDots from "@/public/assets/data/usecroma_logo_dots.json";
import { seeded, tau } from "./art";

const V = T.Vector3;
const colors = new Map<string, T.Color>();
function color(hex: string) {
  if (!colors.has(hex)) colors.set(hex, new T.Color(hex));
  return colors.get(hex)!;
}
function particles() {
  const max = 55000,
    xyz = new T.BufferAttribute(new Float32Array(max * 3), 3),
    tint = new T.BufferAttribute(new Float32Array(max * 4), 4);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", xyz);
  geometry.setAttribute("tint", tint);
  const mat = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { height: { value: 800 } },
    vertexShader: `attribute vec4 tint;varying vec3 v;uniform float height;
 void main(){v=tint.rgb;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(tint.a*height*projectionMatrix[1][1]*.5/-mv.z,1.5,450.);}`,
    fragmentShader: `varying vec3 v;
 void main(){float r=length(gl_PointCoord-.5)*2.;float a=1.-smoothstep(.245,.34,r)+.24*pow(max(0.,1.-r),2.);
 gl_FragColor=vec4(v,a);
 #include <colorspace_fragment>
 }`,
  });
  const points = new T.Points(geometry, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  let count = 0;
  function add(x: number, y: number, z: number, s: number, c: T.Color, a = 1) {
    if (count >= max || a <= 0 || s <= 0) return;
    xyz.setXYZ(count, x, y, z);
    tint.setXYZW(count, c.r * a, c.g * a, c.b * a, s);
    count++;
  }
  function flush(h: number) {
    geometry.setDrawRange(0, count);
    mat.uniforms.height.value = h;
    for (const attr of [xyz, tint]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, count * attr.itemSize);
      attr.needsUpdate = true;
    }
    count = 0;
  }
  return { points, add, flush };
}
function shape(index: number) {
  const p = fireworks[index],
    random = seeded(index + 57);
  return Array.from({ length: p.particle_count }, (_, i) => {
    const f = i / p.particle_count;
    let x = 0,
      y = 0,
      z = 0,
      delay = 0,
      gravity = p.gravity;
    let tint = p.primary_colors[i % p.primary_colors.length];
    if (index === 0) {
      const n = Math.floor(f * 10),
        k = f * 10 - n;
      for (let j = 0; j < 2; j++) {
        const a = ((n + j) * tau) / 10,
          r = ((n + j) % 2 ? 0.43 : 1) * (j ? k : 1 - k);
        x += Math.sin(a) * r;
        y += Math.cos(a) * r;
      }
      z = (random() - 0.5) * 0.16;
    } else if (index === 3) {
      const a = f * tau * 2.5;
      if (f < 0.8) {
        const r = f < 0.4 ? 1 : 0.67;
        x = r * Math.cos(a);
        y = r * Math.sin(a);
        z = 0.22 * Math.cos(a);
      } else {
        const b = (Math.floor(i % 6) * tau) / 6;
        x = Math.cos(b) * (f - 0.8) * 5.8;
        y = Math.sin(b) * (f - 0.8) * 5.8;
        tint = "#ffffff";
      }
    } else {
      const willow = index === 2;
      const n = willow
        ? Math.floor(i / 15)
        : index === 4
          ? Math.floor(i / 6)
          : i;
      const a = n * 2.39996,
        b = willow
          ? 0.15 + (n % 11) * 0.081
          : 1 -
            (2 * n) / (index === 4 ? p.particle_count / 6 : p.particle_count);
      const r = willow ? 1 : 0.6 + random() * 0.48;
      x = Math.cos(a) * Math.sqrt(1 - b * b) * r;
      z = Math.sin(a) * Math.sqrt(1 - b * b) * r;
      y = b * r;
      delay = willow
        ? (i % 15) * 0.018
        : index === 4
          ? (i % 6) * 0.017
          : random() * 0.05;
      if (willow) gravity *= 2.6;
      if (index === 4) tint = p.primary_colors[n % 5];
    }
    return {
      x,
      y,
      z,
      delay,
      gravity,
      c: color(tint),
      spark: random(),
      size: 0.06 + random() * 0.09,
    };
  });
}
const patterns = sizes.map((_, i) => shape(i));
const logo = dots.dots.map((d) => ({ ...d, c: color(d.color) }));
const logo2 = usecromaDots.dots.map((d) => ({ ...d, c: color(d.color) }));
function plan(show: Show, models: T.Group[]) {
  const root = new T.Group();
  const events = show.gifts.map((g, i) => {
    const n = sizes.indexOf(g.size),
      h = dimensions(g.size).height;
    const from = new V(g.x, h * 0.71, g.z);
    const to = new V(
      show.gifts.length === 1 ? 0 : Math.sin(i * 2.4 + 0.4) * 3.92,
      4.65 + n * 0.775 + 0.85 * Math.cos(i * 4.1),
      -1.1 + Math.sin(i * 17) * 1.25,
    );
    const model = models[n].clone();
    model.visible = false;
    root.add(model);
    return { n, from, to, model, start: show.times[i], final: false as false | "ailabs" | "usecroma" };
  });
  const last = models[4].clone();
  root.add(last);
  events.push({
    n: 4,
    from: new V(0, 1.98, -0.16),
    to: new V(0, 6.8, 0),
    model: last,
    start: show.launch,
    final: "ailabs",
  });
  const last2 = models[4].clone();
  root.add(last2);
  events.push({
    n: 4,
    from: new V(0, 1.98, -0.16),
    to: new V(0, 6.7, 0),
    model: last2,
    start: show.logo2Launch,
    final: "usecroma",
  });
  return { root, events };
}
export default function Fireworks({
  show,
  models,
}: {
  show: Show;
  models: T.Group[];
}) {
  const pool = useMemo(particles, []);
  const sequence = useMemo(() => plan(show, models), [show, models]);
  useEffect(
    () => () => {
      pool.points.geometry.dispose();
      pool.points.material.dispose();
    },
    [pool],
  );
  const state = useMemo(() => ({ prev: -1 }), [show]);
  const pos = new V(),
    aim = new V();
  useFrame(({ camera, gl }) => {
    const t = elapsed(show),
      { add } = pool;
    for (const { model, from, to, n, start, final } of sequence.events) {
      const age = t - start,
        flight = age - 0.24,
        b = age - 1.42,
        p = fireworks[n];
      if (age < 0) {
        model.visible = false;
        continue;
      }
      const prev = state.prev - start;
      if (prev < 0 && !final) sound("open", n);
      if (prev < 0.24 && flight >= 0) sound("launch", n);
      if (prev < 1.42 && b >= 0) sound(final ? "finale" : "boom", n);
      model.visible = flight >= 0 && b < 0;
      if (age < 1.2) {
        const a = Math.sin((age / 1.2) * Math.PI);
        add(from.x, from.y + 0.07, from.z, 0.99 * a, color("#ff9b2b"), a);
      }
      if (model.visible) {
        const f = clamp(flight / 1.18);
        model.position.lerpVectors(from, to, f * f);
        model.scale.setScalar(1 + f * 0.45);
        model.quaternion.setFromUnitVectors(
          aim.set(0, 1, 0),
          pos.subVectors(to, from).normalize(),
        );
        const { x, y, z } = model.position;
        add(x, y + 0.09, z, final ? 0.93 : 0.48, color("#ffdf73"));
        for (let j = 0; j < 86; j++) {
          const q = j / 86,
            r = Math.max(0, f - q * 0.28);
          pos.lerpVectors(from, to, r * r);
          add(
            pos.x + Math.sin(j * 87) * q * 0.088,
            pos.y + 0.07,
            pos.z + Math.cos(j * 73) * q * 0.09,
            (1 - q) * 0.133,
            final && j % 2 ? color("#af73ff") : color("#ffb039"),
            1 - q,
          );
        }
      }
      if (b < 0) continue;
      if (b < 0.32)
        add(to.x, to.y, to.z, 1.8 * (1 - b / 0.32), color("#fff3ba"));
      if (final) {
        const activeDots = final === "usecroma" ? logo2 : logo;
        const spread = final === "usecroma" ? 4.6 : 2.4;
        const dotScale = final === "usecroma" ? 0.30 : 0.41;
        const holdEnd = final === "usecroma" ? 5.4 : 4.3;
        const k = 1 - (1 - clamp(b / 0.94)) ** 4,
          fall = clamp((b - holdEnd) / 1.9);
        if (fall < 1) {
          for (let j = 0; j < activeDots.length; j++) {
            const d = activeDots[j];
            pos
              .set(
                d.x * spread * k + Math.sin(j) * fall * 0.33,
                d.y * spread * k - fall * fall * (1.3 + (j % 8) * 0.34),
                0,
              )
              .applyQuaternion(camera.quaternion)
              .add(to);
            add(
              pos.x,
              pos.y,
              pos.z,
              d.size * dotScale * (1 - fall * 0.8),
              d.c,
              (1 - fall) * (0.95 + 0.12 * Math.sin(t * 4 + j)),
            );
          }
        }
      } else if (b < p.duration_sec) {
        const u = b / p.duration_sec,
          rad = 0.52 + p.burst_radius_m * 1.41;
        for (const s of patterns[n]) {
          const f = clamp(u - s.delay),
            k = 1 - (1 - f) ** (n === 2 ? 3 : 5);
          const a =
            clamp((1 - u) * 2.4) *
            (0.72 + 0.28 * Math.cos(s.spark * 68 + t * 15));
          const x = to.x + s.x * k * rad,
            y = to.y + (s.y * k - s.gravity * f * f) * rad,
            z = to.z + s.z * k * rad;
          add(x, y, z, s.size * (n === 2 ? 0.85 : 1.15), s.c, a);
          if (
            p.secondary_crackle &&
            u > 0.38 &&
            s.spark > 0.76 &&
            Math.sin(t * 30 + s.spark * 400) > 0.6
          )
            add(
              x + Math.cos(s.spark * 60) * 0.14,
              y + 0.12,
              z,
              0.139,
              color("#ffb940"),
              a * 1.5,
            );
        }
      }
    }
    state.prev = t;
    pool.flush(gl.domElement.height);
  });
  return (
    <>
      <primitive object={pool.points} />
      <primitive object={sequence.root} />
    </>
  );
}
