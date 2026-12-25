import * as T from "three";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useEffect, use } from "react";
import { MeshoptSimplifier } from "meshoptimizer/simplifier";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { designs, dimensions, sizes, type PublicGift } from "@/lib/gifts";
import { clamp, elapsed, type Show } from "@/lib/show";
import { reduced } from "./detail";
import { contact } from "./art";

function simplify(mesh: T.Mesh) {
  const g = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  if (g.index && g.index.count > 4500 && MeshoptSimplifier.supported) {
    const [index] = MeshoptSimplifier.simplify(
      new Uint32Array(g.index.array),
      g.attributes.position.array as Float32Array,
      3,
      2400,
      0.04,
      ["Permissive"],
    );
    g.setIndex(new T.BufferAttribute(index, 1));
  }
  return g as T.BufferGeometry;
}
function prepare(models: T.Group[], textures: T.Texture[]) {
  const papers = designs.map((_, i) => {
    const [map, normalMap, orm] = textures.slice(i * 3, i * 3 + 3);
    map.colorSpace = T.SRGBColorSpace;
    for (const tex of [map, normalMap, orm]) {
      tex.flipY = false;
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.anisotropy = 4;
    }
    return new T.MeshStandardMaterial({
      map,
      normalMap,
      roughnessMap: orm,
      metalnessMap: orm,
      aoMap: orm,
      metalness: 0.5,
      roughness: 1,
      side: T.DoubleSide,
    });
  });
  const satin = new T.MeshStandardMaterial({
    metalness: 0.34,
    roughness: 0.32,
    side: T.DoubleSide,
  });
  const card = new T.MeshStandardMaterial({
    color: "#ffedbd",
    side: T.DoubleSide,
  });
  const parts = models.map((model) => {
    model.updateMatrixWorld();
    return model.children.map((part) => {
      const pieces: T.BufferGeometry[] = [];
      part.traverse((m) => {
        if (!(m instanceof T.Mesh)) return;
        if (m.material.name === "Flax" || m.material.name.startsWith("Piping"))
          return;
        pieces.push(simplify(m));
      });
      const geo = mergeGeometries(pieces);
      return { name: part.name, geo, far: reduced(geo, 0.22, 0.02) };
    });
  });
  return {
    parts,
    papers,
    satin,
    card,
    shadow: new T.MeshBasicMaterial({
      color: "#100714",
      map: contact(),
      transparent: true,
      depthWrite: false,
    }),
  };
}
function batches(gifts: PublicGift[], assets: ReturnType<typeof prepare>) {
  const group = new T.Group(),
    square = new T.PlaneGeometry(1, 1);
  type Batch = {
    name: string;
    geo: T.BufferGeometry;
    far: T.BufferGeometry;
    mat: T.Material;
    ids: number[];
  };
  const map = new Map<string, Batch>();
  gifts.forEach((gift, i) => {
    const s = sizes.indexOf(gift.size),
      d = designs.findIndex((a) => a.id === gift.designId);
    for (const { name, geo, far } of [
      ...assets.parts[s],
      { name: "Shadow", geo: square, far: square },
    ]) {
      const paper = name.startsWith("Box"),
        key = name + s + (paper ? d : "");
      if (!map.has(key))
        map.set(key, {
          name,
          geo,
          far,
          mat: paper
            ? assets.papers[d]
            : name === "Shadow"
              ? assets.shadow
              : name.startsWith("Ribbon") || name === "Bow_Chonga"
                ? assets.satin
                : assets.card,
          ids: [],
        });
      map.get(key)!.ids.push(i);
    }
  });
  // Raycast a single box per gift, independently of the detailed moving meshes.
  const proxy = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ visible: false }),
    gifts.length,
  );
  const temp = new T.Object3D();
  proxy.userData.ids = gifts.map((g, i) => {
    const { width, height, depth } = dimensions(g.size);
    temp.position.set(g.x, height / 2, g.z);
    temp.rotation.set(0, g.rotationY, 0);
    temp.scale.set(width, height, depth);
    temp.updateMatrix();
    proxy.setMatrixAt(i, temp.matrix);
    return i;
  });
  group.add(proxy);
  const detail: ((away: boolean) => void)[] = [];
  const updates = Array.from(map.values(), ({ name, geo, far, mat, ids }) => {
    const mesh = new T.InstancedMesh(geo, mat, ids.length);
    mesh.frustumCulled = false;
    detail.push((away) => {
      mesh.geometry = away ? far : geo;
    });
    mesh.raycast = () => {};
    const hues: T.Color[] = [];
    if (mat === assets.satin)
      ids.forEach((id, j) => {
        const d = designs.find((a) => a.id === gifts[id].designId)!;
        hues.push(
          new T.Color(name === "Bow_Chonga" ? d.bow_color : d.ribbon_color),
        );
      });
    group.add(mesh);
    const fixed = name.endsWith("Base") || name === "Shadow",
      tissue = name === "Tissue_Paper";
    const update = (show: Show | null, t: number) => {
      let count = 0;
      ids.forEach((id, j) => {
        const gift = gifts[id],
          { width, depth, height } = dimensions(gift.size);
        const age = show ? t - show.times[id] : -1;
        if ((tissue && age < 0) || age >= 1.32) return;
        const k = clamp(age / 1.32),
          lift = 1 - (1 - clamp(age / 0.65)) ** 3;
        temp.position.set(gift.x, 0, gift.z);
        temp.rotation.set(0, gift.rotationY, 0);
        temp.scale.setScalar(1);
        if (name === "Shadow") {
          temp.rotation.x = -Math.PI / 2;
          temp.rotation.order = "YXZ";
          temp.position.y = 0.003;
          temp.scale.set(width * 2.43, depth * 2.43, 1);
        } else if (!fixed) {
          const multiplier = tissue
            ? 0.52
            : name === "Bow_Chonga"
              ? 1.29
              : name === "Gift_Tag"
                ? 1.12
                : 1;
          temp.position.y =
            lift * (0.39 + height) * multiplier + 0.14 * Math.sin(k * Math.PI);
          temp.position.x += Math.sin(id * 78 + 1) * k * 0.39;
          temp.rotation.y += k * 1.65 * multiplier;
          temp.rotation.z = k * 0.84;
          temp.scale.setScalar(
            tissue && age < 0 ? 0 : 1 - clamp((k - 0.51) / 0.49),
          );
        }
        temp.updateMatrix();
        if (hues[j]) mesh.setColorAt(count, hues[j]);
        mesh.setMatrixAt(count++, temp.matrix);
      });
      mesh.count = count;
      mesh.visible = count > 0;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.instanceMatrix.needsUpdate = true;
    };
    update(null, 0);
    return fixed ? null : update;
  });
  return {
    group,
    updates,
    detail,
    dispose: () => {
      group.children.forEach((m) => (m as T.InstancedMesh).dispose());
      square.dispose();
      proxy.geometry.dispose();
      proxy.material.dispose();
    },
  };
}
export default function Gifts({
  models,
  textures,
  gifts,
  show,
  hover,
  select,
}: {
  models: T.Group[];
  textures: T.Texture[];
  gifts: PublicGift[];
  show: Show | null;
  hover: (s: string) => void;
  select: (g: PublicGift) => void;
}) {
  use(MeshoptSimplifier.ready);
  const assets = useMemo(() => prepare(models, textures), [models, textures]);
  const items = useMemo(() => batches(gifts, assets), [gifts, assets]);
  useEffect(() => () => items.dispose(), [items]);
  useEffect(() => {
    if (!show) items.updates.forEach((fn) => fn?.(null, 0));
  }, [show, items]);
  useFrame(({ camera }) => {
    const far = camera.position.length() > 8;
    items.detail.forEach((fn) => fn(far));
    if (show) {
      const t = elapsed(show);
      items.updates.forEach((fn) => fn?.(show, t));
    }
  });
  function hit(e: ThreeEvent<MouseEvent>) {
    e.stopPropagation();
    return gifts[e.object.userData.ids[e.instanceId!]];
  }
  return (
    <primitive
      object={items.group}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => hover(hit(e).id)}
      onPointerOut={() => hover("")}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (e.delta < 5 && !show) select(hit(e));
      }}
    />
  );
}
