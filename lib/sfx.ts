let context: AudioContext | undefined;
let noise: AudioBuffer;
let enabled = false;

// Original eight-bar loop. Render the piano and bell partials once and wrap
// their release tails into the next bar so the loop seam is continuous.
function music(ctx: AudioContext) {
  const rate = 24000,
    beat = 0.54;
  const loop = ctx.createBuffer(2, rate * beat * 32, rate);
  function note(midi: number, time: number, volume: number, bell = false) {
    const hz = 440 * 2 ** ((midi - 69) / 12);
    const start = Math.round(time * beat * rate);
    const l = loop.getChannelData(0),
      r = loop.getChannelData(1);
    for (let i = 0; i < rate * 2.7; i++) {
      const t = i / rate,
        phase = t * hz * 2 * Math.PI;
      const env =
        volume * (1 - Math.exp(-t * 110)) * Math.exp(-t * (bell ? 2.2 : 3.3));
      const sample =
        env *
        (Math.sin(phase) +
          0.34 * Math.sin(phase * 2.003) +
          0.15 * Math.sin(phase * (bell ? 4.21 : 3.01)) * Math.exp(-t * 6));
      l[(start + i) % l.length] += sample;
      r[(start + i + (bell ? 280 : 93)) % l.length] += sample * 0.91;
    }
  }
  const chords = [
    [50, 57, 61, 66],
    [47, 54, 62, 66],
    [43, 55, 59, 66],
    [45, 52, 59, 61],
    [42, 54, 57, 62],
    [43, 50, 59, 64],
    [40, 52, 55, 62],
    [45, 55, 61, 64],
  ];
  const melody = [
    [78, 81, 85, 83],
    [81, 78, 74, 76],
    [79, 83, 86, 81],
    [76, 73, 76, 81],
    [85, 81, 78, 74],
    [76, 79, 83, 86],
    [88, 86, 83, 79],
    [81, 76, 73, 76],
  ];
  chords.forEach((chord, bar) => {
    [0, 2, 1, 3, 0, 2, 3, 1].forEach((index, i) =>
      note(chord[index], bar * 4 + i * 0.5, index ? 0.023 : 0.047),
    );
    melody[bar].forEach((m, i) =>
      note(m, bar * 4 + [0, 1.5, 2, 3.5][i], 0.028, true),
    );
  });
  const source = ctx.createBufferSource();
  source.buffer = loop;
  source.loop = true;
  source.connect(ctx.destination);
  source.start();
}

export async function toggle() {
  if (!context) {
    context = new AudioContext();
    noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    music(context);
  }
  enabled = !enabled;
  if (enabled) await context.resume();
  else await context.suspend();
  return enabled;
}

// Bass pitch, decay, crackle density and launch whistle.
const profiles: Record<string, [number, number, number, number]> = {
  bell_spark: [330, 0.32, 3, 1520],
  peony_pop: [151, 0.41, 6, 860],
  willow_hiss: [111, 0.92, 9, 620],
  ice_chimes: [232, 0.58, 4, 1180],
  finale_salvo: [93, 1.12, 17, 490],
  palm_roar: [84, 1.4, 7, 430],
  heart_duet: [196, 0.65, 3, 970],
  orbital_whistle: [124, 0.79, 5, 1290],
  quad_snap: [174, 0.47, 4, 710],
  silver_fizz: [213, 0.4, 20, 1610],
  five_pops: [189, 0.26, 2, 1030],
  crown_thunder: [68, 1.72, 26, 320],
  finale: [94, 1.23, 11, 870],
};
export function sound(kind: "launch" | "boom" | "finale", profile: string) {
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
  const [pitch, decay, count, whistle] = profiles[profile];
  if (kind === "launch") {
    hiss(2800, 0.061, 0.84);
    tone(whistle, whistle * 1.82, 0.009, 0.65);
    return;
  }
  tone(pitch, 32, 0.103, decay);
  hiss(pitch * 2, 0.28, decay);
  if (
    profile === "heart_duet" ||
    profile === "bell_spark" ||
    profile === "ice_chimes"
  ) {
    tone(880, 880, 0.019, 1.25);
    tone(pitch * 6, pitch * 6, 0.014, 1.34);
  }
  if (profile === "palm_roar" || profile === "willow_hiss")
    hiss(1540, 0.093, 1.89);
  if (profile === "orbital_whistle") tone(1360, 420, 0.019, 0.86);
  for (let i = 0; i < count; i++) {
    const delay =
      profile === "quad_snap"
        ? 0.89 + i * 0.068
        : 0.14 + Math.random() * (count > 15 ? 2.2 : 0.74);
    hiss(
      profile === "quad_snap" ? 940 : 5200,
      profile === "quad_snap" ? 0.14 : 0.044,
      0.076,
      delay,
    );
  }
  if (kind === "finale")
    for (const hz of [293.66, 369.99, 440, 554.37, 659.25])
      tone(hz, hz, 0.032, 4.8);
}
