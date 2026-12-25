import * as T from "three";
export const tau = Math.PI * 2;
export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function paint(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export function glow() {
  return paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    ["#ffffff", "#ffffffa0", "#ffffff48", "#ffffff18", "#ffffff00"].forEach(
      (s, i) => g.addColorStop([0, 0.07, 0.21, 0.5, 1][i], s),
    );
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}
export function contact() {
  return paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#ffffffff");
    g.addColorStop(0.36, "#fffffff5");
    g.addColorStop(0.61, "#ffffff80");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}
export function moon() {
  return paint(256, 256, (c) => {
    c.fillStyle = "#ffedbd";
    c.beginPath();
    c.arc(128, 128, 98, 0, tau);
    c.fill();
    c.globalCompositeOperation = "destination-out";
    c.beginPath();
    c.arc(166, 94, 104, 0, tau);
    c.fill();
  });
}
export function stones() {
  const rand = seeded(35);
  const tex = paint(2048, 2048, (c) => {
    c.fillStyle = "#392c33";
    c.fillRect(0, 0, 2048, 2048);
    c.translate(1024, 1024);
    for (let i = 0; i < 57; i++) {
      const r = i * 18.4,
        n = Math.max(1, Math.round((tau * (r + 9)) / 31)),
        a = tau / n;
      c.rotate(rand() * tau);
      for (let j = 0; j < n; j++) {
        c.rotate(a);
        c.beginPath();
        c.arc(0, 0, r + 17.9, 0.5 / (r + 17), a - 0.5 / (r + 17));
        c.arc(0, 0, r + 0.5, a - 0.5 / (r + 17), 0.5 / (r + 17), true);
        c.closePath();
        const l = 33 + rand() * 13;
        c.fillStyle =
          "hsl(" +
          (10 + rand() * 24) +
          " " +
          (6 + rand() * 13) +
          "% " +
          l +
          "%)";
        c.fill();
        c.strokeStyle = "#c5967026";
        c.lineWidth = 1.6;
        c.stroke();
      }
    }
    for (let i = 0; i < 165000; i++) {
      c.fillStyle = rand() > 0.5 ? "#fce9d51c" : "#09051a23";
      c.fillRect(rand() * 2048 - 1024, rand() * 2048 - 1024, rand() * 4, 1.7);
    }
  });
  tex.anisotropy = 8;
  return tex;
}
export function inlay() {
  return paint(1024, 1024, (c) => {
    c.translate(512, 512);
    for (const r of [315, 322, 395, 403, 467, 473, 497]) {
      c.strokeStyle = "#eeaf59";
      c.lineWidth = r === 403 ? 5 : 1.8;
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.stroke();
    }
    for (let i = 0; i < 64; i++) {
      c.rotate(tau / 64);
      c.fillStyle = i % 4 ? "#d59854" : "#ffe092";
      const w = i % 4 ? 5 : 12,
        h = i % 4 ? 11 : 29;
      c.beginPath();
      c.moveTo(434 - h, 0);
      c.lineTo(431, -3);
      c.lineTo(434, -w);
      c.lineTo(437, -3);
      c.lineTo(434 + h, 0);
      c.lineTo(437, 3);
      c.lineTo(434, w);
      c.lineTo(431, 3);
      c.fill();
      c.beginPath();
      c.moveTo(325, -15);
      c.lineTo(392, 0);
      c.lineTo(325, 15);
      c.stroke();
    }
  });
}
// A seamless, layered horizon with warm lights scattered along the foothills.
export function skyline() {
  const rand = seeded(349);
  return paint(8192, 1024, (c) => {
    const noise = Array.from({ length: 8192 }, () => rand() - 0.5);
    const peaks = [
      [430, 166, 310],
      [1590, 93, 420],
      [2440, 180, 280],
      [3540, 174, 320],
      [4540, 242, 405],
      [5660, 147, 330],
      [6800, 221, 390],
      [7640, 90, 310],
    ];
    for (let l = 0; l < 3; l++) {
      const g = c.createLinearGradient(0, 445, 0, 754);
      g.addColorStop(0, ["#121738", "#111436", "#0e1026"][l]);
      g.addColorStop(1, ["#332655", "#28254b", "#14122e"][l]);
      c.fillStyle = g;
      const y: number[] = [];
      for (let x = 0; x < 8192; x++) {
        let h = 0;
        for (const [p, a, w] of peaks)
          h = Math.max(
            h,
            a * Math.pow(Math.max(0, 1 - Math.abs(p - x + l * 90) / w), 1.45),
          );
        y[x] =
          698 +
          l * 24 -
          h * [1, 0.54, 0.24][l] +
          13 * Math.sin((x * tau * 20) / 8192 + l) +
          4 * Math.sin((x * tau * 71) / 8192) +
          2 * Math.sin((x * tau * 173) / 8192) +
          noise[x] * 5;
        c.fillRect(x, Math.floor(y[x]), 1, 640);
      }
      if (l > 0)
        for (let i = 0; i < 4500; i++) {
          const x = Math.floor(rand() * 8192),
            b = y[x] + rand() * 65 + 5;
          c.fillStyle = rand() > 0.4 ? "#ffbb74" : "#fff0aa";
          c.globalAlpha = 0.17 + rand() * 0.73;
          c.fillRect(x, b, 1 + rand() * 2, 1.6);
          c.globalAlpha = 1;
        }
    }
  });
}
export function palm() {
  const rand = seeded(92);
  return paint(768, 1024, (c) => {
    c.translate(384, 307);
    c.fillStyle = "#130f20";
    c.beginPath();
    c.moveTo(-18, 740);
    c.quadraticCurveTo(74, 290, -10, 0);
    c.lineTo(11, -3);
    c.quadraticCurveTo(110, 290, 51, 740);
    c.fill();
    for (let i = 0; i < 17; i++) {
      const dx = (rand() * 225 + 110) * (i % 2 ? 1 : -1),
        dy = rand() * 354 - 175,
        bend = 130 + rand() * 150;
      const shade = ["#0d1629", "#101c30", "#16203b", "#0b1428"][i % 4];
      c.strokeStyle = shade;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(dx * 0.6, dy * 0.45 - bend, dx, dy);
      c.stroke();
      c.fillStyle = shade;
      for (let j = 0; j < 90; j++) {
        const t = j / 90,
          x = dx * (1.2 * t - 0.2 * t * t),
          y = dy * (0.9 * t + 0.1 * t * t) - 2 * bend * t * (1 - t);
        const len = (1 - t * 0.85) * (rand() * 44 + 57);
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(
          x + dx * 0.078,
          y + len * 0.38,
          x + dx * 0.068 + rand() * 9,
          y + len * (j % 2 ? 1 : -0.18),
        );
        c.lineTo(x + 2.7, y);
        c.fill();
      }
    }
  });
}
export function arcade() {
  return paint(2048, 512, (c) => {
    const rand = seeded(12);
    c.fillStyle = "#21172a";
    c.fillRect(0, 170, 2048, 342);
    for (let i = 0; i < 16; i++) {
      const x = i * 128;
      const light = c.createRadialGradient(x + 64, 466, 3, x + 64, 388, 147);
      light.addColorStop(0, "#ffbc5e");
      light.addColorStop(0.46, "#aa4e28");
      light.addColorStop(1, "#311a2b");
      c.fillStyle = light;
      c.fillRect(x, 240, 128, 272);
      c.beginPath();
      c.arc(x + 64, 331, 50, Math.PI, tau);
      c.lineTo(x + 114, 512);
      c.lineTo(x + 14, 512);
      c.fillStyle = "#150f22";
      c.fill();
      c.fillStyle = rand() > 0.4 ? "#ffb962" : "#793c33";
      c.fillRect(x + 35, 370, 58, 91);
      c.fillStyle = "#291526";
      for (let k = 0; k < 4; k++) c.fillRect(x + 35 + k * 18, 370, 4, 92);
      c.fillRect(x + 35, 403, 58, 6);
      c.fillStyle = "#cf854b";
      c.fillRect(x, 255, 128, 6);
      c.fillRect(x - 2, 321, 20, 9);
      c.fillStyle = "#ffdf92";
      for (let j = 0; j < 8; j++)
        c.fillRect(x + j * 16, 249 + Math.sin((j / 8) * Math.PI) * 21, 4, 5);
    }
    c.fillStyle = "#22162a";
    c.fillRect(0, 212, 2048, 25);
    c.fillStyle = "#9e4930";
    c.fillRect(0, 236, 2048, 4);
  });
}
