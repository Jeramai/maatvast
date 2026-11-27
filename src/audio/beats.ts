import type { Hit, Voice } from './synth';

export type Beat = {
  id: string;
  name: string;
  style: string;
  bpm: number;
  hits: Hit[];
};

function steps(voice: Voice, list: number[], gain?: number): Hit[] {
  return list.map((step) => ({ step, voice, gain }));
}

const allSixteenths = Array.from({ length: 16 }, (_, i) => i);
const eighths = [0, 2, 4, 6, 8, 10, 12, 14];

export const beats: Beat[] = [
  {
    id: 'bounce',
    name: 'Bounce',
    style: 'Southern',
    bpm: 140,
    hits: [
      ...steps('kick', [0, 7, 10]),
      ...steps('snare', [4, 12]),
      ...steps('clap', [4, 12], 0.5),
      ...steps('hat', eighths, 0.8),
      ...steps('hat', [13, 15], 0.5),
      { step: 0, voice: 'bass', note: 33 },
      { step: 10, voice: 'bass', note: 36 },
    ],
  },
  {
    id: 'snare-rush',
    name: 'Snare Rush',
    style: 'Snel',
    bpm: 150,
    hits: [
      ...steps('kick', [0, 6, 8, 11]),
      ...steps('snare', [4, 12]),
      ...steps('snare', [14, 15], 0.35),
      ...steps('hat', allSixteenths, 0.6),
      { step: 0, voice: 'bass', note: 31 },
      { step: 8, voice: 'bass', note: 34 },
    ],
  },
  {
    id: 'late-night',
    name: 'Late Night',
    style: 'Rustig',
    bpm: 128,
    hits: [
      ...steps('kick', [0, 10]),
      ...steps('clap', [4, 12]),
      ...steps('hat', eighths, 0.55),
      ...steps('openHat', [14], 0.6),
      { step: 0, voice: 'bass', note: 29 },
    ],
  },
  {
    id: 'trunk-rattle',
    name: 'Trunk Rattle',
    style: 'Zware bas',
    bpm: 160,
    hits: [
      ...steps('kick', [0, 3, 8, 10]),
      ...steps('snare', [4, 12]),
      ...steps('hat', eighths, 0.7),
      ...steps('hat', [5, 7, 13], 0.4),
      { step: 0, voice: 'bass', note: 28, gain: 1.2 },
      { step: 3, voice: 'bass', note: 28, gain: 0.9 },
      { step: 10, voice: 'bass', note: 31, gain: 1.1 },
    ],
  },
];

export function beatById(id: string): Beat {
  return beats.find((b) => b.id === id) ?? beats[0];
}
