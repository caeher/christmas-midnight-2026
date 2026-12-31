import * as T from "three";
import { useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { profile, height, type Profile } from "@/lib/fireworks";
import { type Show, clamp, elapsed } from "@/lib/show";
import { sound } from "@/lib/sfx";
import dots from "@/public/assets/data/ailabs_logo_dots.json";
import usecromaDots from "@/public/assets/data/usecroma_logo_dots.json";
import { pattern } from "@/lib/patterns";

const V = T.Vector3;
const colors = new Map<string, T.Color>();
function color(hex: string) {
  if (!colors.has(hex)) colors.set(hex, new T.Color(hex));
  return colors.get(hex)!;
}
function particles() {
  const max = 6000,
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

// Static attributes are shared between launches. The GPU evaluates each
// trajectory at an absolute timestamp, even when joining mid-flight.
function burstGeometry(p: Profile, shot: number) {
  const seeds = pattern(p, shot);
  const geo = new T.BufferGeometry();
  const attr = (name: string, n: number, values: number[]) =>
    geo.setAttribute(name, new T.Float32BufferAttribute(values, n));
  attr(
    "position",
    3,
    seeds.flatMap((s) => [s.x, s.y, s.z]),
  );
  attr(
    "spark",
    4,
    seeds.flatMap((s) => [s.phase, s.size, s.dx, s.dy]),
  );
  attr(
    "hue",
    4,
    seeds.flatMap((s) => [...color(s.color).toArray(), s.tail]),
  );
  attr(
    "accent",
    3,
    seeds.flatMap((s) => color(s.secondary).toArray()),
  );
  return geo;
}
function burstMaterial(p: Profile) {
  const code = p.burst_shape;
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      age: { value: 0 },
      resolution: { value: 800 },
      radius: { value: p.burst_radius_m },
      gravity: { value: p.gravity },
      trail: { value: p.trail_length },
    },
    defines: {
      CROSS: +(code === "crossette"),
      STROBE: +(code === "strobe_glitter"),
      CRACKLE: +p.secondary_crackle,
      ARCH: +["willow", "kamuro", "golden_palm"].includes(code),
    },
    vertexShader: `
 attribute vec4 spark,hue;
 attribute vec3 accent;
 varying vec4 light;
 uniform float age,resolution,radius,gravity,trail;
 void main(){
 float tail=hue.a;
 float t=max(0.,age-tail*trail*.38);
 float k=1.-pow(1.-t,4.);
 float alpha=(1.-smoothstep(.45,1.,age))*(.84+.16*sin(32.*age+spark.x*60.));
 float diameter=spark.y*1.25;
 vec3 rgb=hue.rgb;
 #if ARCH
 k=1.-pow(1.-t,2.6);
 diameter*=1.46-.88*tail;
 alpha*=.91-.62*tail;
 #endif
 vec3 q=position*k;
 q.y-=gravity*t*t;
 #if CROSS
 float split=smoothstep(.32,.7,age);
 q=position*(1.-pow(max(0.,1.-age*2.5),2.));
 q.xy+=spark.zw*split*(1.-tail*.94);
 q.y-=gravity*age*age;
 rgb=mix(rgb,accent,split*(1.-tail));
 alpha*=mix(step(tail,.001)*.32,.88,smoothstep(.32,.42,age));
 #endif
 #if STROBE
 float flash=smoothstep(.5,.96,sin(age*122.+spark.x*47.));
 alpha*=.045+1.55*flash;
 diameter*=.7+flash;
 #endif
 #if CRACKLE
 float burst=fract(age*6.+spark.x*9.);
 if(age>.45 && spark.x>.69 && burst<.66){
 q.xy+=vec2(sin(spark.x*800.),cos(spark.x*800.))*.19*burst;
 rgb=accent;alpha*=2.2*(1.-burst);diameter*=1.45;
 }
 #endif
 vec4 eye=modelViewMatrix*vec4(q*radius,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(diameter*resolution*projectionMatrix[1][1]*.5/-eye.z,3.,90.);
 light=vec4(rgb,alpha*smoothstep(.0,.035,t));
 }`,
    fragmentShader: `
 varying vec4 light;
 void main(){
 float r=length(gl_PointCoord-.5)*2.;
 float halo=pow(max(0.,1.-r),2.4);
 float core=1.-smoothstep(.09,.32,r);
 gl_FragColor=vec4(light.rgb+.035*core,light.a*(core+.63*halo));
 #include <colorspace_fragment>
 }`,
  });
}

const logos = [dots.dots, usecromaDots.dots].map((list) =>
  list.map((d) => ({ ...d, c: color(d.color) })),
);
const flight = 1.22;
function plan(show: Show) {
  const root = new T.Group();
  const buffers = new Map<string, T.BufferGeometry>();
  const events = show.fireworks.flatMap((g, i) => {
    const p = profile(g.fireworkId),
      roman = p.burst_shape === "roman_candle";
    return Array.from({ length: roman ? 5 : 1 }, (_, shot) => {
      const key = p.id + shot;
      if (!buffers.has(key)) buffers.set(key, burstGeometry(p, shot));
      const points = new T.Points(buffers.get(key)!, burstMaterial(p));
      points.position.set(g.x, p.ascent_height_m, g.z);
      points.frustumCulled = false;
      points.visible = false;
      root.add(points);
      return {
        points,
        p,
        start: show.times[i] + shot * 0.55,
        from: height(p.id),
        duration: p.duration_sec - (roman ? 2.2 : 0),
        tint: color(p.primary_colors[shot]),
      };
    });
  });
  return {
    events,
    root,
    dispose() {
      buffers.forEach((g) => g.dispose());
      events.forEach((e) => e.points.material.dispose());
    },
  };
}
export default function Fireworks({ show }: { show: Show }) {
  const pool = useMemo(particles, []);
  const sequence = useMemo(() => plan(show), [show]);
  useEffect(() => () => sequence.dispose(), [sequence]);
  useEffect(
    () => () => {
      pool.points.geometry.dispose();
      pool.points.material.dispose();
    },
    [pool],
  );
  const state = useMemo(() => ({ prev: -1 }), [show]);
  const pos = new V();
  useFrame(({ camera, gl }) => {
    const t = elapsed(show),
      { add } = pool;
    // Skip expired cues on a late join or a suspended tab.
    const prev = Math.max(state.prev, t - 0.16);
    function comet(
      x: number,
      z: number,
      from: number,
      to: number,
      age: number,
      hue: T.Color,
      sfx: string,
    ) {
      const b = age - flight;
      if (age < 0 || b > 0.24) return;
      if (prev < t - age) sound("launch", sfx);
      if (b >= 0) {
        if (prev < t - b) sound(sfx === "finale" ? "finale" : "boom", sfx);
        add(x, to, z, 1.7 * (1 - b / 0.24), color("#fff0bb"));
        return;
      }
      const u = age / flight;
      add(x, from + (to - from) * u * (2 - u), z, 0.49, hue);
      for (let j = 0; j < 70; j++) {
        const q = j / 70,
          v = u - 0.31 * q;
        if (v < 0) break;
        add(
          x + Math.sin(j * 73) * q * 0.075,
          from + (to - from) * v * (2 - v),
          z + Math.cos(j * 31) * q * 0.075,
          0.15 * (1 - q),
          j % 3 ? hue : color("#ffdc86"),
          1 - q,
        );
      }
    }
    for (const { points, p, start, from, duration, tint } of sequence.events) {
      const age = t - start,
        b = age - flight;
      const { x, y, z } = points.position;
      comet(x, z, from, y, age, tint, p.sound_profile);
      points.visible = b >= 0 && b < duration;
      if (points.visible) {
        const u = points.material.uniforms;
        u.age.value = b / duration;
        u.resolution.value = gl.domElement.height;
      }
    }
    for (let index = 0; index < 2; index++) {
      const age = t - (index ? show.logo2Launch : show.launch);
      const b = age - 1.42;
      comet(0, 0, 2.2, 7.5, b + flight, color("#ffdc86"), "finale");
      if (b < 0) continue;
      const spread = index ? 4.6 : 2.4,
        scale = index ? 0.3 : 0.41;
      const k = 1 - (1 - clamp(b / 0.94)) ** 4,
        fall = clamp((b - (index ? 5.4 : 3.85)) / 1.9);
      if (fall >= 1) continue;
      const list = logos[index];
      for (let j = 0; j < list.length; j++) {
        const d = list[j];
        pos
          .set(
            d.x * spread * k + Math.sin(j) * fall * 0.33,
            d.y * spread * k - fall * fall * (1.3 + (j % 8) * 0.34),
            0,
          )
          .applyQuaternion(camera.quaternion);
        add(
          pos.x,
          pos.y + 7.5,
          pos.z,
          d.size * scale * (1 - fall * 0.8),
          d.c,
          (1 - fall) * (0.95 + 0.12 * Math.sin(t * 4 + j)),
        );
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
