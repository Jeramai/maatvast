import { describe, expect, test } from 'bun:test';

import { beats } from './beats';
import { barSeconds, clickHits, renderBar } from './synth';

const SR = 48000;

describe('renderBar', () => {
  test('makes exactly one bar of audio', () => {
    expect(renderBar(clickHits(), 120, SR).length).toBe(Math.round(barSeconds(120) * SR));
  });

  test('keeps every beat below clipping', () => {
    for (const beat of beats) {
      const bar = renderBar(beat.hits, beat.bpm, SR);
      const peak = bar.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
      expect(peak).toBeLessThanOrEqual(0.9 + 1e-6);
      expect(peak).toBeGreaterThan(0.3);
    }
  });

  test('starts each click on its beat', () => {
    const bar = renderBar(clickHits(), 120, SR);
    const beatFrames = (60 / 120) * SR;
    expect(Math.abs(bar[Math.round(beatFrames) + 5])).toBeGreaterThan(0.05);
    expect(Math.abs(bar[Math.round(beatFrames) - 200])).toBeLessThan(0.001);
  });
});
