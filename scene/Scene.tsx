"use client";
import { Suspense, useMemo, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF, useTexture } from "@react-three/drei";
import * as T from "three";
import {
  sizes,
  designs,
  dimensions,
  fireworks,
  type PublicGift,
} from "@/lib/gifts";
import { elapsed, type Show, type View } from "@/lib/show";
import { MeshoptSimplifier } from "meshoptimizer/simplifier";
import { use } from "react";
import { launchModel } from "./detail";
import Plaza from "./Plaza";
import Gifts from "./Gifts";
import Fireworks from "./Fireworks";

const urls = [
  "/assets/models/tree.glb",
  ...sizes.map((s) => "/assets/models/gifts/gift_" + s + ".glb"),
  ...fireworks.map((f) => f.url),
];
const maps = designs.flatMap((d) =>
  [d.albedo, d.normal, d.orm].map((m) => "/assets/" + m),
);
useGLTF.preload(urls);
useTexture.preload(maps);
const V = T.Vector3;
type Props = {
  gifts: PublicGift[];
  mine?: PublicGift;
  view: View;
  show: Show | null;
  ready: () => void;
  select: (g: PublicGift) => void;
};
function Camera({
  view,
  show,
  count,
}: {
  view: View;
  show: Show | null;
  count: number;
}) {
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const { size } = useThree();
  const moving = useRef(true),
    first = useRef(true);
  const eye = new V(),
    target = new V();
  useEffect(() => {
    moving.current = true;
  }, [view, size, count > 20]);
  useFrame(({ camera }, dt) => {
    const c = controls.current;
    if (!c || (!moving.current && !show)) return;
    const aspect = size.width / size.height;
    const mobile = aspect < 0.77;
    const dist =
      Math.max(mobile ? 5.5 : 4.86, 2.64 / aspect) +
      (count > 20 ? (mobile ? 1.7 : 1.16) : 0);
    eye.set(0, count > 20 ? 2.36 : 1.46, dist);
    target.set(0, count > 20 ? 0.85 : 1.01, 0);
    let rate = 4.3;
    if (view.focus) {
      const g = view.focus,
        d = dimensions(g.size);
      const zoom = Math.max(0.89, (d.width * 2.8) / Math.min(1, aspect));
      target.set(g.x, d.height * 0.68, g.z);
      eye.set(
        g.x + Math.sin(g.rotationY) * zoom,
        d.height + 0.49 * zoom,
        g.z + Math.cos(g.rotationY) * zoom,
      );
    }
    if (view.mode === "Cielo" || show) {
      const finale = show && elapsed(show) > show.launch - 0.4;
      const wide = Math.max(14.15, 11.4 / aspect);
      eye.set(
        0,
        finale ? 1.4 : 2.55,
        finale ? Math.max(10.6, 5.7 / aspect) : wide,
      );
      target.set(0, finale ? 6.44 : 4.96, 0);
      rate = finale ? 1.65 : 2;
    }
    const f = first.current ? 1 : 1 - Math.exp(-rate * dt);
    first.current = false;
    camera.position.lerp(eye, f);
    c.target.lerp(target, f);
    camera.lookAt(c.target);
    c.maxPolarAngle = target.y > 3 ? 2.64 : Math.PI * 0.495;
    if (camera.position.distanceToSquared(eye) < 0.00001)
      moving.current = false;
  });
  useFrame(({ camera }) => {
    // When pulling back beyond the perimeter, clip the foreground cables and lamps.
    const near = Math.max(
      0.025,
      camera.position.z - Math.max(4.4, (view.focus?.z ?? 0) + 1),
    );
    if (camera.near !== near) {
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    if (camera.position.y < 0.12) {
      camera.position.y = 0.12;
      camera.lookAt(controls.current!.target);
    }
  });
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      enablePan={false}
      enabled={!show}
      rotateSpeed={0.61}
      minDistance={0.68}
      maxDistance={34}
      minPolarAngle={0.21}
      onStart={() => {
        moving.current = false;
      }}
    />
  );
}
function Labels({ gifts, mine, view, hover, show }: Props & { hover: string }) {
  const host = useRef<HTMLDivElement | null>(null);
  const v = new V();
  useEffect(() => {
    const div = document.createElement("div");
    div.className = "labels";
    document.getElementById("plaza")!.appendChild(div);
    host.current = div;
    return () => div.remove();
  }, []);
  const timestamps = useMemo(
    () => new Map(gifts.map((g, i) => [g, show?.times[i] ?? 0])),
    [gifts, show],
  );
  const candidates = useMemo(
    () =>
      [...gifts].sort((a, b) => {
        const rank = (g: PublicGift) =>
          g.id === hover
            ? 4
            : g.id === view.focus?.id
              ? 3
              : g.id === mine?.id
                ? 2
                : g.ring === 0
                  ? 1
                  : 0;
        return rank(b) - rank(a) || b.z - a.z;
      }),
    [gifts, mine, view, hover],
  );
  useFrame(({ camera, size: { width, height } }) => {
    if (!host.current) return;
    const used: number[][] = [];
    const t = show ? elapsed(show) : 0;
    let total = 0;
    for (const g of candidates) {
      const active =
        g.id === mine?.id || g.id === hover || g.id === view.focus?.id;
      const age = show ? t - timestamps.get(g)! : -1;
      const opening = age >= 0 && age < 0.72;
      if (
        !active &&
        !opening &&
        (show || (gifts.length > 20 && (g.ring > 0 || total >= 5)))
      )
        continue;
      v.set(
        g.x,
        dimensions(g.size).height + (g.id === view.focus?.id ? 0.062 : 0.12),
        g.z,
      ).project(camera);
      if (v.z > 1 || v.z < 0) continue;
      const w = Math.min(width * 0.43, 39 + g.name.length * 7.8),
        x = Math.min(
          width - w / 2 - 4,
          Math.max(w / 2 + 4, ((v.x + 1) * width) / 2),
        );
      let y = ((1 - v.y) * height) / 2;
      if (!active && (Math.abs(v.x) > 1 || y < 100 || y > height - 70))
        continue;
      y = Math.max(115, Math.min(y, height - (show ? 48 : 137)));
      const blocked = () =>
        used.some(
          ([a, b, c]) =>
            Math.abs(x - a) < (w + c) / 2 + 4 && Math.abs(y - b) < 29,
        );
      if (blocked() && !active && !opening && gifts.length > 20) continue;
      const home = y;
      while (blocked() && y > 155) y -= 30;
      if (blocked()) {
        y = home;
        while (blocked() && y < height - 75) y += 30;
      }
      used.push([x, y, w]);
      let el = host.current.children[total] as HTMLDivElement;
      if (!el) {
        el = document.createElement("div");
        host.current.appendChild(el);
      }
      total++;
      const label = (g.id === mine?.id ? "★ " : "") + g.name;
      if (el.textContent !== label) el.textContent = label;
      const cls = active || opening ? "active" : "";
      if (el.className !== cls) el.className = cls;
      el.style.transform =
        "translate3d(" + x + "px," + y + "px,0) translate(-50%,-100%)";
    }
    while (host.current.childElementCount > total)
      host.current.lastChild!.remove();
  });
  return null;
}
function AdaptiveResolution() {
  const sample = useRef({ frames: 0, time: 0 });
  useFrame(({ viewport, setDpr }, dt) => {
    const s = sample.current;
    if (dt > 0.25) return;
    s.time += dt;
    s.frames++;
    if (s.time < 3) return;
    const fps = s.frames / s.time;
    if (fps < 54 && viewport.dpr > 0.82)
      setDpr(Math.max(0.82, viewport.dpr - 0.2));
    else if (fps > 61 && viewport.dpr < viewport.initialDpr)
      setDpr(Math.min(viewport.initialDpr, viewport.dpr + 0.1));
    s.frames = s.time = 0;
  });
  return null;
}
function Content(props: Props) {
  use(MeshoptSimplifier.ready);
  const all = useGLTF(urls);
  const textures = useTexture(maps);
  const models = useMemo(() => all.slice(1, 6).map((m) => m.scene), [all]);
  const rockets = useMemo(
    () => all.slice(6).map((m) => launchModel(m.scene)),
    [all],
  );
  const [hover, setHover] = useState("");
  useEffect(() => {
    const id = requestAnimationFrame(props.ready);
    return () => cancelAnimationFrame(id);
  }, [props.ready]);
  return (
    <>
      <AdaptiveResolution />
      <Camera view={props.view} show={props.show} count={props.gifts.length} />
      <Plaza tree={all[0].scene} />
      <Gifts
        models={models}
        textures={textures}
        gifts={props.gifts}
        hover={setHover}
        select={props.select}
        show={props.show}
      />
      <Labels {...props} hover={hover} />
      {props.show && <Fireworks models={rockets} show={props.show} />}
    </>
  );
}
export default function Scene(props: Props) {
  return (
    <Canvas
      dpr={[1, 1.6]}
      camera={{ position: [0, 1.46, 4.86], near: 0.025, far: 115, fov: 46 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
        toneMapping: T.ACESFilmicToneMapping,
        toneMappingExposure: 1.12,
      }}
      fallback={<p>Activa WebGL para visitar la plaza.</p>}
    >
      <Suspense fallback={null}>
        <Content {...props} />
      </Suspense>
    </Canvas>
  );
}
