import * as T from "three";
import { useMemo, useEffect } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { catalog, height, profile, type PublicFirework } from "@/lib/fireworks";
import { reduced } from "./detail";
import { glow, contact } from "./art";

function prepare(model: T.Group) {
  model.updateMatrixWorld();
  const parts = new Map<T.Material, T.BufferGeometry[]>();
  const ember = new T.Vector3();
  model.traverse((o) => {
    if (/FuseEmber|Ember_Glow/.test(o.name))
      new T.Box3().setFromObject(o, true).getCenter(ember);
    if (!(o instanceof T.Mesh)) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    g.deleteAttribute("tangent");
    if (!parts.has(o.material)) parts.set(o.material, []);
    parts.get(o.material)!.push(g);
  });
  return {
    ember,
    groups: Array.from(parts, ([material, items]) => {
      const full = mergeGeometries(items);
      return { material, full, low: reduced(full, 0.24, 0.018) };
    }),
  };
}

function batches(
  entries: PublicFirework[],
  models: ReturnType<typeof prepare>[],
) {
  const group = new T.Group();
  const proxy = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ visible: false }),
    entries.length,
  );
  const floor = new T.InstancedMesh(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: contact(),
      transparent: true,
      depthWrite: false,
      color: 0x130817,
    }),
    entries.length,
  );
  group.add(proxy, floor);
  const embers: T.Vector3[] = [];
  const detail: ((low: boolean) => void)[] = [];
  const transforms = entries.map((g, i) => {
    const p = profile(g.fireworkId),
      { width, depth } = p.footprint_m,
      h = height(p.id);
    const base = new T.Matrix4().makeRotationY(g.rotationY);
    proxy.setMatrixAt(
      i,
      base
        .clone()
        .scale(new T.Vector3(width, h, depth))
        .setPosition(g.x, h / 2, g.z),
    );
    floor.setMatrixAt(
      i,
      base
        .clone()
        .scale(new T.Vector3(width * 1.94, 1, depth * 1.94))
        .setPosition(g.x, 0.004, g.z),
    );
    return base
      .scale(new T.Vector3().setScalar(p.display_scale))
      .setPosition(g.x, 0, g.z);
  });
  catalog.forEach((p, n) => {
    const items = transforms.filter((_, i) => entries[i].fireworkId === p.id);
    if (!items.length) return;
    const model = models[n];
    items.forEach((m) => embers.push(model.ember.clone().applyMatrix4(m)));
    for (const part of model.groups) {
      const mesh = new T.InstancedMesh(part.low, part.material, items.length);
      items.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.raycast = () => {};
      detail.push((low) => {
        mesh.geometry = low ? part.low : part.full;
      });
      group.add(mesh);
    }
  });
  const sparks = new T.Points(
    new T.BufferGeometry().setFromPoints(embers),
    new T.PointsMaterial({
      map: glow(),
      size: 0.6,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      color: 0xff8122,
      toneMapped: false,
    }),
  );
  sparks.raycast = floor.raycast = () => {};
  group.add(sparks);
  return {
    group,
    detail,
    sparks,
    dispose() {
      group.children.forEach((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
      });
      for (const mesh of [floor, proxy, sparks]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      sparks.material.map?.dispose();
      floor.material.map?.dispose();
    },
  };
}
export default function Launchers({
  entries,
  models,
  hover,
  select,
  playing,
}: {
  entries: PublicFirework[];
  models: T.Group[];
  hover: (id: string) => void;
  select: (g: PublicFirework) => void;
  playing: boolean;
}) {
  const prepared = useMemo(() => models.map(prepare), [models]);
  const batch = useMemo(() => batches(entries, prepared), [entries, prepared]);
  useEffect(() => () => batch.dispose(), [batch]);
  useFrame(({ camera, clock }) => {
    batch.detail.forEach((fn) => fn(playing || camera.position.length() > 5.5));
    batch.sparks.material.opacity =
      0.84 + 0.16 * Math.sin(clock.elapsedTime * 8);
  });
  function hit(e: ThreeEvent<MouseEvent>) {
    e.stopPropagation();
    return entries[e.instanceId!];
  }
  return (
    <primitive
      object={batch.group}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => hover(hit(e).id)}
      onPointerOut={() => hover("")}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (!playing && e.delta < 5) select(hit(e));
      }}
    />
  );
}
