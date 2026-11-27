export type Voice = 'kick' | 'snare' | 'clap' | 'hat' | 'openHat' | 'bass' | 'tick' | 'accent';

export type Hit = { step: number; voice: Voice; gain?: number; note?: number };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 4294967296) * 2 - 1;
  };
}

function kick(sr: number): Float32Array {
  const out = new Float32Array(Math.round(0.35 * sr));
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const freq = 48 + 110 * Math.exp(-t / 0.03);
    phase += (2 * Math.PI * freq) / sr;
    out[i] = Math.sin(phase) * Math.exp(-t / 0.12);
  }
  return out;
}

function bass(sr: number, note = 36): Float32Array {
  const out = new Float32Array(Math.round(0.7 * sr));
  const base = 440 * 2 ** ((note - 69) / 12);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const freq = base * (1 + 1.5 * Math.exp(-t / 0.02));
    phase += (2 * Math.PI * freq) / sr;
    out[i] = Math.tanh(1.8 * Math.sin(phase)) * 0.8 * Math.exp(-t / 0.35);
  }
  return out;
}

function snare(sr: number): Float32Array {
  const out = new Float32Array(Math.round(0.25 * sr));
  const noise = rng(11);
  let prev = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const n = noise();
    const bright = n - prev;
    prev = n;
    const tone = Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t / 0.05);
    out[i] = (bright * 0.55 * Math.exp(-t / 0.09) + tone * 0.5) * 0.9;
  }
  return out;
}

function clap(sr: number): Float32Array {
  const out = new Float32Array(Math.round(0.3 * sr));
  const noise = rng(23);
  let prev = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const n = noise();
    const bright = n - prev;
    prev = n;
    const burst = t < 0.03 ? Math.exp(-(t % 0.01) / 0.003) : Math.exp(-(t - 0.03) / 0.09);
    out[i] = bright * 0.6 * burst;
  }
  return out;
}

function hat(sr: number, decay: number): Float32Array {
  const out = new Float32Array(Math.round(decay * 6 * sr));
  const noise = rng(5);
  let p1 = 0;
  let p2 = 0;
  for (let i = 0; i < out.length; i++) {
    const n = noise();
    const high = n - 2 * p1 + p2;
    p2 = p1;
    p1 = n;
    out[i] = high * 0.18 * Math.exp(-i / sr / decay);
  }
  return out;
}

function tick(sr: number, freq: number): Float32Array {
  const out = new Float32Array(Math.round(0.05 * sr));
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    out[i] = Math.sin(2 * Math.PI * freq * t) * 0.5 * Math.exp(-t / 0.012);
  }
  return out;
}

const makers: Record<Voice, (sr: number, note?: number) => Float32Array> = {
  kick,
  bass,
  snare,
  clap,
  hat: (sr) => hat(sr, 0.025),
  openHat: (sr) => hat(sr, 0.12),
  tick: (sr) => tick(sr, 1600),
  accent: (sr) => tick(sr, 2400),
};

export function barSeconds(bpm: number): number {
  return (60 / bpm) * 4;
}

/** Renders hits into one bar; tails wrap to the start so the bar loops without a click. */
export function renderBar(hits: Hit[], bpm: number, sr: number): Float32Array<ArrayBuffer> {
  const length = Math.round(barSeconds(bpm) * sr);
  const out = new Float32Array(length);
  const stepFrames = length / 16;
  const cache = new Map<string, Float32Array>();
  for (const hit of hits) {
    const key = `${hit.voice}:${hit.note ?? ''}`;
    let sound = cache.get(key);
    if (!sound) {
      sound = makers[hit.voice](sr, hit.note);
      cache.set(key, sound);
    }
    const start = Math.round(hit.step * stepFrames);
    const gain = hit.gain ?? 1;
    for (let i = 0; i < sound.length; i++) {
      out[(start + i) % length] += sound[i] * gain;
    }
  }
  let peak = 0;
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(out[i]));
  if (peak > 0.9) {
    const scale = 0.9 / peak;
    for (let i = 0; i < length; i++) out[i] *= scale;
  }
  return out;
}

export function clickHits(): Hit[] {
  return [0, 4, 8, 12].map((step) => ({ step, voice: step === 0 ? 'accent' : 'tick' }));
}
