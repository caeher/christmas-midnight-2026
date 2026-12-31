"use client";
import { Suspense, useMemo, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import * as T from "three";
import {
  catalog,
  signZ,
  height as launcherHeight,
  profile,
  type PublicFirework,
} from "@/lib/fireworks";
import { elapsed, type Show, type View } from "@/lib/show";
import { MeshoptSimplifier } from "meshoptimizer/simplifier";
import { use } from "react";
import LedSign2027 from "./LedSign2027";
import Plaza from "./Plaza";
import Launchers from "./Launchers";
import Fireworks from "./Fireworks";

const urls = ["/assets/models/tree.glb", ...catalog.map((p) => p.glb)];
useGLTF.preload(urls);
const V = T.Vector3;
type Props = {
  entries: PublicFirework[];
  mine?: PublicFirework;
  view: View;
  show: Show | null;
  ready: () => void;
  select: (g: PublicFirework) => void;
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

    const dense = count > 20;
    // Reserve screen space above the physical sign for the responsive timer.
    const compact = size.height <= 630 && aspect > 1;
    const header = compact
      ? 74
      : size.width <= 780
        ? 149
        : Math.max(18, size.height * 0.035) + 103;
    const top = Math.max(0.174, header / size.height);
    const dist = Math.max(
      dense ? 9.3 : 7.15,
      8.55 / aspect - 6.1,
      7.15 + Math.max(0, top - 0.18) * 25,
    );
    eye.set(0, dense ? 3.27 : 2.35, dist);
    const pitch =
      Math.atan((4.95 - eye.y) / (dist - signZ)) -
      Math.atan((0.5 - top) * 2 * Math.tan((23 * Math.PI) / 180));
    target.set(0, Math.max(1.58, eye.y + dist * Math.tan(pitch)), 0);
    let rate = 4.3;
    if (view.focus) {
      const g = view.focus,
        h = launcherHeight(g.fireworkId),
        d = profile(g.fireworkId).footprint_m;
      const zoom = Math.max(
        1.18,
        h * 2.45,
        (Math.max(d.width, d.depth) * 1.85) / aspect,
      );
      target.set(g.x, h * 0.54, g.z);
      eye.set(
        g.x + Math.sin(g.rotationY) * zoom,
        h + 0.36 * zoom,
        g.z + Math.cos(g.rotationY) * zoom,
      );
    }
    if (view.mode === "Cielo" || show) {
      const finale = show && elapsed(show) > show.launch - 0.25;
      const wide = Math.max(17.5, 15.2 / aspect + 1.75);
      eye.set(
        0,
        finale ? 1.85 : 3.45,
        finale ? Math.max(10.6, 6.1 / aspect) : wide,
      );
      target.set(0, finale ? 7.5 : Math.max(6.45, wide * 0.235), 0);
      rate = finale ? 2.25 : 3;
      if (show && elapsed(show) > 1.2 && moving.current) first.current = true;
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
      camera.position.z - Math.max(5.5, (view.focus?.z ?? 0) + 1),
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
      maxDistance={65}
      minPolarAngle={0.21}
      onStart={() => {
        moving.current = false;
      }}
    />
  );
}
function Labels({
  entries,
  mine,
  view,
  hover,
  show,
}: Props & { hover: string }) {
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
    () => new Map(entries.map((g, i) => [g, show?.times[i] ?? 0])),
    [entries, show],
  );
  const candidates = useMemo(
    () =>
      [...entries].sort((a, b) => {
        const rank = (g: PublicFirework) =>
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
    [entries, mine, view, hover],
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
      const launching = age >= 0 && age < 0.72;
      if (
        !active &&
        !launching &&
        (show || total >= Math.min(7, Math.floor(width / 112)))
      )
        continue;
      v.set(
        g.x,
        launcherHeight(g.fireworkId) + (g.id === view.focus?.id ? 0.062 : 0.12),
        g.z,
      ).project(camera);
      if ((!active && (v.z > 1 || v.z < -1)) || (show && t >= show.launch))
        continue;
      const w = Math.min(width * 0.43, 44 + g.name.length * 8.8),
        x = Math.min(
          width - w / 2 - 4,
          Math.max(w / 2 + 4, ((v.x + 1) * width) / 2),
        );
      let y = ((1 - v.y) * height) / 2;
      if (
        !active &&
        (Math.abs(v.x) > 1 ||
          y < 140 ||
          y > height - (show ? 40 : 140) ||
          (!show && g.z < 0 && Math.abs(g.x) < 1))
      )
        continue;
      y = Math.max(115, Math.min(y, height - (show ? 48 : 167)));
      const blocked = () =>
        used.some(
          ([a, b, c]) =>
            Math.abs(x - a) < (w + c) / 2 + 4 && Math.abs(y - b) < 29,
        );
      if (blocked() && !active) continue;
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
      const cls = active || launching ? "active" : "";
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
  const models = useMemo(() => all.slice(1).map((m) => m.scene), [all]);
  const [hover, setHover] = useState("");
  useEffect(() => {
    const id = requestAnimationFrame(props.ready);
    return () => cancelAnimationFrame(id);
  }, [props.ready]);
  return (
    <>
      <AdaptiveResolution />
      <Camera
        view={props.view}
        show={props.show}
        count={props.entries.length}
      />
      <Plaza tree={all[0].scene} />
      <LedSign2027 show={props.show} />
      <Launchers
        models={models}
        playing={!!props.show}
        entries={props.entries}
        hover={setHover}
        select={props.select}
      />
      <Labels {...props} hover={hover} />
      {props.show && <Fireworks show={props.show} />}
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
