import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { reduced } from "./detail";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  arcade,
  glow,
  contact,
  inlay,
  moon,
  palm,
  seeded,
  skyline,
  stones,
  tau,
} from "./art";
const V = T.Vector3;
const gold = "#ffb042";
type Light = [number, number, number, number, string];
function lights(items: Light[], map: T.Texture, shimmer = 0, drift = 0) {
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      items.flatMap((a) => a.slice(0, 3) as number[]),
      3,
    ),
  );
  geo.setAttribute(
    "tint",
    new T.Float32BufferAttribute(
      items.flatMap((a) => [...new T.Color(a[4]).toArray(), a[3]]),
      4,
    ),
  );
  const mat = new T.ShaderMaterial({
    uniforms: {
      map: { value: map },
      t: { value: 0 },
      resolution: { value: 800 },
      shimmer: { value: shimmer },
      drift: { value: drift },
    },
    vertexShader: `attribute vec4 tint; uniform float resolution,t,drift,shimmer;varying vec3 v;
 void main(){float p=position.x*15.+position.z*6.;
 vec3 pos=position+vec3(sin(t*.4+p),sin(t*.62+p),cos(t*.5+p))*drift;
 vec4 mv=modelViewMatrix*vec4(pos,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(tint.a*resolution/-mv.z,1.4,440.);
 v=tint.rgb*(1.+shimmer*sin(t*2.+p));}`,
    fragmentShader: `uniform sampler2D map;varying vec3 v;
 void main(){gl_FragColor=vec4(v,min(1.,texture2D(map,gl_PointCoord).a*1.65));
 #include <colorspace_fragment>
 }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  return new T.Points(geo, mat);
}
function batch(geo: T.BufferGeometry, mat: T.Material, points: number[][]) {
  const obj = new T.InstancedMesh(geo, mat, points.length);
  points.forEach(([x, y, z, s = 1, h = s, d = s, a = 0], i) =>
    obj.setMatrixAt(
      i,
      new T.Matrix4()
        .makeRotationY(a)
        .scale(new V(s, h, d))
        .setPosition(x, y, z),
    ),
  );
  return obj;
}
function surroundings(source: T.Group) {
  const rand = seeded(2026),
    group = new T.Group(),
    halo = glow(),
    lamps: Light[] = [],
    fairy: Light[] = [],
    stars: Light[] = [],
    bugs: Light[] = [],
    bulbs: number[][] = [];
  const sky = new T.Mesh(
    new T.SphereGeometry(75, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;void main(){
 float y=normalize(v).y;
 vec3 col=mix(vec3(.57,.26,.39),vec3(.13,.155,.44),smoothstep(-.04,.16,y));
 col=mix(col,vec3(.045,.07,.23),smoothstep(.045,.34,y));
 col=mix(col,vec3(.012,.018,.075),smoothstep(.35,.98,y));
 gl_FragColor=vec4(col,1.);}`,
    }),
  );
  sky.renderOrder = -10;
  group.add(sky);
  for (let i = 0; i < 6300; i++) {
    const a = rand() * tau,
      b = rand() * 1.42,
      r = 47 * Math.cos(b);
    stars.push([
      Math.cos(a) * r,
      47 * Math.sin(b),
      Math.sin(a) * r,
      0.122 + rand() ** 6 * 0.39,
      rand() > 0.3 ? "#dde6ff" : "#ffcf9d",
    ]);
  }
  for (let i = 0; i < 160; i++)
    bugs.push([
      rand() * 13 - 6.5,
      rand() ** 2 * 3.2 + 0.04,
      rand() * 11 - 6,
      0.032 + rand() * 0.061,
      gold,
    ]);
  const horizon = new T.Mesh(
    new T.CylinderGeometry(49, 49, 38.5, 160, 1, true),
    new T.MeshBasicMaterial({
      side: T.BackSide,
      map: skyline(),
      alphaTest: 0.3,
    }),
  );
  horizon.position.y = 9.4;
  group.add(horizon);
  const crescent = new T.Sprite(
    new T.SpriteMaterial({ map: moon(), depthWrite: false }),
  );
  crescent.position.set(10.45, 9.1, -31);
  crescent.scale.setScalar(3.2);
  group.add(crescent);
  lamps.push([10.45, 9.1, -31, 12, "#ae7942"]);
  const buildings: number[][] = [],
    palms: number[][] = [];
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    buildings.push([
      Math.sin(a) * 17,
      1.05,
      -Math.cos(a) * 17,
      9.2,
      2.75,
      1,
      -a,
    ]);
    const b = a + 0.355;
    palms.push([
      Math.sin(b) * 12,
      2.12,
      -Math.cos(b) * 12,
      4,
      4.32 + rand() * 0.93,
      1,
      -b,
    ]);
  }
  group.add(
    batch(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({ map: arcade(), alphaTest: 0.4 }),
      buildings,
    ),
    batch(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({
        map: palm(),
        alphaTest: 0.35,
        side: T.DoubleSide,
      }),
      palms,
    ),
  );
  const iron = new T.MeshStandardMaterial({
    color: "#21182a",
    roughness: 0.45,
    metalness: 0.45,
  });
  const brass = new T.MeshStandardMaterial({
    color: "#b76e30",
    metalness: 0.5,
    roughness: 0.31,
  });
  const glass = new T.MeshBasicMaterial({ color: "#ffe699" });
  const posts: number[][] = [],
    bases: number[][] = [],
    caps: number[][] = [],
    globes: number[][] = [],
    trim: number[][] = [],
    wires: T.Vector3[] = [];
  const post = (i: number) => {
    const a = ((i + 0.5) * tau) / 12;
    return new V(
      7.4 * Math.sin(a),
      i % 12 === 0 || i % 12 === 11 ? 2.44 : 3.6,
      -7.4 * Math.cos(a),
    );
  };
  for (let i = 0; i < 12; i++) {
    const p = post(i),
      q = post(i + 1),
      { x, y, z } = p;
    posts.push([x, y / 2, z, 0.038, y, 0.038]);
    bases.push(
      [x, 0.24, z, 0.14, 0.48, 0.14],
      [x, 0.06, z, 0.2, 0.12, 0.2],
      [x, y - 0.22, z, 0.105, 0.17, 0.105],
    );
    trim.push(
      [x, 0.49, z, 0.095, 0.046, 0.095],
      [x, y - 0.12, z, 0.16, 0.045, 0.16],
      [x, y + 0.22, z, 0.205, 0.036, 0.205],
    );
    caps.push(
      [x, y + 0.3, z, 0.23, 0.18, 0.23],
      [x, y + 0.42, z, 0.05, 0.13, 0.05],
    );
    globes.push([x, y + 0.05, z, 0.146, 0.314, 0.146]);
    for (let j = 0; j < 6; j++)
      posts.push([
        x + 0.145 * Math.sin((j * tau) / 6),
        y + 0.05,
        z + 0.145 * Math.cos((j * tau) / 6),
        0.009,
        0.34,
        0.009,
      ]);
    lamps.push(
      [x, y + 0.05, z, 2.9, "#ff8b1a"],
      [x, y + 0.05, z, 0.96, "#ffc74b"],
    );
    if (i === 0 || i === 11 || i === 2 || i === 9) {
      const light = new T.PointLight("#ff972f", 24, 5.5);
      light.position.set(x * 0.96, y - 0.42, z * 0.96);
      group.add(light);
    }
    for (let row = 0; row < 2; row++) {
      let prev = p;
      for (let j = 0; j <= 23; j++) {
        const f = j / 23,
          pt = p.clone().lerp(q, f);
        pt.y -=
          0.24 +
          row * 0.33 +
          (row ? 0.48 : 0.72) * (Math.cosh(1) - Math.cosh(2 * f - 1));
        if (j) wires.push(prev, pt);
        prev = pt;
        if (row === 1 && j % 2 === 0) continue;
        bulbs.push([pt.x, pt.y - 0.035, pt.z, 0.036, 0.047, 0.036]);
        lamps.push([pt.x, pt.y - 0.035, pt.z, 0.44, j % 3 ? gold : "#ffda7f"]);
      }
    }
  }
  group.add(
    new T.LineSegments(
      new T.BufferGeometry().setFromPoints(wires),
      new T.LineBasicMaterial({ color: "#211426" }),
    ),
    batch(new T.CylinderGeometry(1, 1, 1, 8), iron, posts),
    batch(new T.CylinderGeometry(0.65, 1, 1, 8), iron, bases),
    batch(new T.ConeGeometry(1, 1, 8), iron, caps),
    batch(new T.CylinderGeometry(1, 1, 1, 8), brass, trim),
    batch(new T.CylinderGeometry(1, 0.8, 1, 6), glass, globes),
  );
  const stone = stones();
  const ground = new T.Mesh(
    new T.RingGeometry(0, 11.5, 128, 32),
    new T.MeshStandardMaterial({
      map: stone,
      bumpMap: stone,
      bumpScale: 0.058,
      roughness: 0.56,
      color: "#887683",
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.004;
  group.add(ground);
  const edge = new T.Mesh(
    new T.RingGeometry(10, 58, 100, 24),
    new T.MeshBasicMaterial({ color: "#251a28" }),
  );
  edge.rotation.x = -Math.PI / 2;
  edge.position.y = -0.01;
  // The sky camera clips lamps between the viewer and the plaza. Clamp only
  // floor depth to the near plane so the paving continues into the foreground.
  for (const floor of [ground, edge]) {
    floor.material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
       gl_Position.z = max(gl_Position.z, -gl_Position.w + 0.00001);`,
      );
    };
  }
  group.add(edge);
  const medallion = new T.Mesh(
    new T.PlaneGeometry(2.58, 2.58),
    new T.MeshBasicMaterial({
      map: inlay(),
      transparent: true,
      depthWrite: false,
      color: "#dfaa69",
    }),
  );
  medallion.rotation.x = -Math.PI / 2;
  group.add(medallion);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(3.5, 3.5),
    new T.MeshBasicMaterial({
      color: 0,
      map: contact(),
      transparent: true,
      opacity: 0.67,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  group.add(shadow);
  const pools = posts
    .filter((a) => a[3] === 0.038)
    .map(([x, , z]) => [x, 0.003, z, 6.9, 1, 6.9]);
  const floorPlane = new T.PlaneGeometry().rotateX(-Math.PI / 2);
  group.add(
    batch(
      floorPlane,
      new T.MeshBasicMaterial({
        map: halo,
        color: "#ff892a",
        transparent: true,
        opacity: 0.93,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
      pools,
    ),
  );
  group.add(
    batch(
      floorPlane,
      new T.MeshBasicMaterial({
        map: contact(),
        color: "#11091a",
        opacity: 0.59,
        transparent: true,
        depthWrite: false,
      }),
      pools.map(([x, y, z]) => [x, y, z, 1.34, 1, 1.34]),
    ),
  );
  // Combine repeated ornament draws, retaining the GLB's material maps.
  source.updateMatrixWorld();
  const groups = new Map<T.Material, T.BufferGeometry[]>();
  source.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return;
    let mat = obj.material as T.MeshStandardMaterial;
    const g = obj.geometry.clone().applyMatrix4(obj.matrixWorld);
    if (obj.parent?.name === "Star_Topper") {
      mat = mat.clone();
      mat.emissive.set("#ff9a19");
      mat.emissiveIntensity = 1.4;
    }
    if (mat.name === "Candlelight") {
      const pos = g.attributes.position;
      for (let j = 0; j < pos.count; j += Math.round(pos.count / 105)) {
        const v = new V().fromBufferAttribute(pos, j);
        fairy.push([v.x, v.y, v.z, 0.178, "#ff9c25"]);
      }
    }
    if (!groups.has(mat)) groups.set(mat, []);
    groups.get(mat)!.push(g);
  });
  const detail: ((far: boolean) => void)[] = [];
  groups.forEach((gs, m) => {
    const full = mergeGeometries(gs),
      low = reduced(full, 0.28, 0.006);
    const obj = new T.Mesh(full, m);
    detail.push((far) => {
      obj.geometry = far ? low : full;
    });
    group.add(obj);
  });
  // Additional pin lights on the tips of the boughs.
  for (let i = 0; i < 180; i++) {
    const a = i * 2.4,
      y = 0.37 + rand() * 1.59,
      r = (2.16 - y) * 0.445 + rand() * 0.069;
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r;
    bulbs.push([x, y, z, 0.0105]);
    fairy.push([x, y, z, 0.145 + rand() * 0.105, "#ff9c2c"]);
  }
  group.add(batch(new T.SphereGeometry(1, 7, 5), glass, bulbs));
  fairy.push(
    [0, 2.14, 0.04, 1.23, "#f58915"],
    [0, 2.14, 0.06, 0.39, "#ffcc58"],
  );
  const effects = [
    lights(stars, halo, 0.6),
    lights(lamps, halo, 0.08),
    lights(fairy, halo, 0.3),
    lights(bugs, halo, 0.9, 0.23),
  ];
  group.add(...effects);
  return { group, effects, detail };
}
export default function Plaza({ tree }: { tree: T.Group }) {
  const world = useMemo(() => surroundings(tree), [tree]);
  useFrame(({ clock, gl, camera }) => {
    const far = camera.position.length() > 8;
    world.detail.forEach((fn) => fn(far));
    world.effects.forEach((o) => {
      const u = o.material.uniforms;
      u.t.value = clock.elapsedTime;
      u.resolution.value = gl.domElement.height;
    });
  });
  return (
    <>
      <primitive object={world.group} />
      <hemisphereLight args={["#fff0eb", "#ad728a", 1.04]} />
      <directionalLight position={[2, 5, 4]} color="#fff0d5" intensity={1.55} />
      <directionalLight
        position={[-2, 3, -3]}
        color="#95baff"
        intensity={1.22}
      />
      <pointLight
        position={[0.1, 0.3, 1.09]}
        color="#ff9833"
        intensity={2.2}
        distance={3}
      />
      <pointLight
        position={[-0.8, 1, -0.6]}
        color="#ffab37"
        intensity={2}
        distance={3}
      />
      <pointLight
        position={[0, 2.2, 0.32]}
        color="#ffc34c"
        intensity={0.55}
        distance={1.8}
      />
    </>
  );
}
