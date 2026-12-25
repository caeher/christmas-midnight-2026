let context: AudioContext | undefined;
let noise: AudioBuffer;
let bgm: HTMLAudioElement | undefined;
let enabled = false;

function getBgm() {
  if (!bgm && typeof Audio !== "undefined") {
    bgm = new Audio("/assets/navidad_bgm.mp3");
    bgm.loop = true;
    bgm.volume = 0.26;
    bgm.preload = "auto";
  }
  return bgm;
}

export async function toggle() {
  if (!context) {
    context = new AudioContext();
    noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  await context.resume();
  enabled = !enabled;
  const music = getBgm();
  if (enabled) {
    if (music) {
      music.volume = 0.26;
      music.play().catch(() => {});
    }
  } else {
    if (music) music.pause();
    await context.suspend();
  }
  return enabled;
}

export function sound(
  kind: "open" | "launch" | "boom" | "finale",
  size: number,
) {
  if (!context || !enabled) return;
  const ctx = context;
  function envelope(volume: number, length: number, delay = 0) {
    const t = ctx.currentTime + delay,
      g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    g.connect(ctx.destination);
    return { t, g };
  }
  function tone(hz: number, end: number, vol: number, duration: number) {
    const { t, g } = envelope(vol, duration),
      o = ctx.createOscillator();
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(end, t + duration * 0.5);
    o.connect(g);
    o.start(t);
    o.stop(t + duration);
  }
  function hiss(freq: number, vol: number, duration: number, delay = 0) {
    const { t, g } = envelope(vol, duration, delay),
      n = ctx.createBufferSource(),
      f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    f.frequency.exponentialRampToValueAtTime(freq * 0.4, t + duration);
    n.buffer = noise;
    n.connect(f);
    f.connect(g);
    n.start(t);
    n.stop(t + duration);
  }
  if (kind === "open") tone(1250, 1240, 0.028, 0.45);
  if (kind === "launch") hiss(2800, 0.084, 0.84);
  if (kind === "boom" || kind === "finale") {
    tone(115, 31, 0.1 + size * 0.015, 0.68);
    hiss(196, 0.39, 1.3);
    for (let i = 0; i < 5 + size; i++)
      hiss(5200, 0.045, 0.066, 0.16 + Math.random() * 0.72);
  }
  if (kind === "finale")
    for (const hz of [261.63, 329.63, 392, 493.88, 587.33])
      tone(hz, hz, 0.052, 4.8);
}