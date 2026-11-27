import { describe, expect, test } from 'bun:test';

import { OnsetDetector } from './onset';

const SR = 48000;

function noise(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296 - 0.5;
  };
}

function signal(seconds: number, bursts: number[]): Float32Array {
  const out = new Float32Array(Math.round(seconds * SR));
  const rnd = noise(7);
  for (let i = 0; i < out.length; i++) out[i] = rnd() * 0.002;
  for (const at of bursts) {
    const start = Math.round(at * SR);
    for (let i = 0; i < 0.09 * SR && start + i < out.length; i++) {
      const t = i / SR;
      out[start + i] += (Math.sin(2 * Math.PI * 220 * t) * 0.3 + rnd() * 0.3) * Math.exp(-t / 0.02);
    }
  }
  return out;
}

function detect(samples: Float32Array, chunk = 480): number[] {
  const detector = new OnsetDetector(SR);
  const found: number[] = [];
  for (let i = 0; i < samples.length; i += chunk) {
    found.push(...detector.push(samples.subarray(i, i + chunk), i));
  }
  return found.map((f) => f / SR);
}

describe('OnsetDetector', () => {
  test('finds each burst within 6 ms', () => {
    const bursts = [0.5, 1.0, 1.37];
    const found = detect(signal(2, bursts));
    expect(found).toHaveLength(3);
    found.forEach((t, i) => expect(Math.abs(t - bursts[i])).toBeLessThan(0.006));
  });

  test('separates syllables one 16th apart at 140 BPM', () => {
    const step = 60 / 140 / 4;
    const bursts = [0.4, 0.4 + step, 0.4 + 2 * step, 0.4 + 3 * step];
    expect(detect(signal(1.2, bursts))).toHaveLength(4);
  });

  test('ignores steady background noise', () => {
    expect(detect(signal(1.5, []))).toHaveLength(0);
  });

  test('gives the same result for any chunk size', () => {
    const samples = signal(2, [0.3, 0.9]);
    expect(detect(samples, 128)).toEqual(detect(samples, 1024));
  });
});
