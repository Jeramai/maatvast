import AsyncStorage from '@react-native-async-storage/async-storage';
import { File } from 'expo-file-system';
import { useSyncExternalStore } from 'react';

import type { Backing } from '@/audio/engine';
import type { TipTone } from '@/audio/feedback';
import type { Mark } from '@/audio/scoring';

import type { Song } from '@/data/songs';

import { dayKey } from './days';

export type Headphones = 'wired' | 'bluetooth';

export type Tempo = { beatId: string; bpm: number };

export type TakeKind = 'drill' | 'rhyme' | 'breath' | 'verse';

export type Input = 'voice' | 'tap';

export type Take = {
  id: string;
  kind: TakeKind;
  refId: string;
  title: string;
  date: string;
  duration: number;
  pct: number;
  hit: number;
  early: number;
  late: number;
  miss: number;
  /** One string per bar, 16 chars: h, e, l, m or - for an empty step. */
  rows: string[];
  tip: string;
  tipTone: TipTone;
  breaths: number[];
  path: string | null;
  input?: Input;
  backing: Backing;
  backingAt: number;
};

export type Sprint = { date: string; word: string; score: number };

export type State = {
  ready: boolean;
  latencyMs: number | null;
  tapLatencyMs: number | null;
  quiet: boolean;
  headphones: Headphones;
  goalMin: 5 | 10 | 15;
  tick: boolean;
  tempo: Record<string, Tempo>;
  best: Record<string, number>;
  days: string[];
  takes: Take[];
  songs: Song[];
  sprints: Sprint[];
  verse: string[];
  breathRung: number;
};

const initial: State = {
  ready: false,
  latencyMs: null,
  tapLatencyMs: null,
  quiet: false,
  headphones: 'wired',
  goalMin: 10,
  tick: false,
  tempo: {},
  best: {},
  days: [],
  takes: [],
  sprints: [],
  songs: [],
  verse: [
    'Ik kom binnen en ze kijken, ja ik doe het weer',
    "Koffie in m'n hand, ik ben de baas van de sfeer",
    'Ze vragen hoe ik het doe, ik zeg: gewoon elke keer',
    'Code draait in een keer, ik heb geen fouten meer',
    "Telefoon in m'n zak, ik oefen in de trein",
    'Koptelefoon op, de wereld wordt heel klein',
    'Elke tel is raak, ja ik blijf op de lijn',
    'Groen op elke snare, zo hoort het te zijn',
  ],
  breathRung: 0,
};

const KEY = 'maatvast:v1';
const MAX_TAKES = 40;
const MAX_SPRINTS = 100;

let state = initial;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => {
    l();
  });
}

function persist() {
  const { ready: _ready, ...saved } = state;
  AsyncStorage.setItem(KEY, JSON.stringify(saved)).catch(() => {});
}

export function update(change: Partial<State> | ((s: State) => Partial<State>)) {
  const patch = typeof change === 'function' ? change(state) : change;
  state = { ...state, ...patch };
  emit();
  persist();
}

export async function load() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const saved = raw ? (JSON.parse(raw) as Partial<State> & { rhyme?: { lines: string[] } }) : {};
    const { rhyme, ...rest } = saved;
    const songs = rest.songs ?? (rhyme ? [{ id: 'eerste', title: 'Mijn eerste nummer', album: '', lines: rhyme.lines, bank: [], updated: new Date().toISOString() }] : []);
    state = { ...initial, ...rest, songs, ready: true };
  } catch {
    state = { ...initial, ready: true };
  }
  emit();
}

export function getState(): State {
  return state;
}

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => select(state),
  );
}

export function tempoFor(key: string, fallback: Tempo): Tempo {
  return state.tempo[key] ?? fallback;
}

function deleteFile(path: string | null) {
  if (!path) return;
  try {
    const file = new File(path.startsWith('file://') ? path : `file://${path}`);
    if (file.exists) file.delete();
  } catch {
    // A missing file needs no cleanup.
  }
}

export function addTake(take: Take) {
  update((s) => {
    const takes = [take, ...s.takes];
    takes.slice(MAX_TAKES).forEach((t) => deleteFile(t.path));
    const best = take.kind === 'drill' ? { ...s.best, [take.refId]: Math.max(s.best[take.refId] ?? 0, take.pct) } : s.best;
    const today = dayKey(new Date(take.date));
    const days = s.days.includes(today) ? s.days : [...s.days, today];
    return { takes: takes.slice(0, MAX_TAKES), best, days };
  });
}

export function addSprint(sprint: Sprint) {
  update((s) => {
    const today = dayKey(new Date(sprint.date));
    const days = s.days.includes(today) ? s.days : [...s.days, today];
    return { sprints: [sprint, ...s.sprints].slice(0, MAX_SPRINTS), days };
  });
}

export function addSong(song: Song) {
  update((s) => ({ songs: [...s.songs, song] }));
}

export function updateSong(id: string, change: Partial<Song> | ((song: Song) => Partial<Song>)) {
  update((s) => ({
    songs: s.songs.map((song) => (song.id === id ? { ...song, ...(typeof change === 'function' ? change(song) : change), updated: new Date().toISOString() } : song)),
  }));
}

export function removeSong(id: string) {
  update((s) => ({ songs: s.songs.filter((song) => song.id !== id) }));
}

export function removeTake(id: string) {
  update((s) => {
    const take = s.takes.find((t) => t.id === id);
    deleteFile(take?.path ?? null);
    return { takes: s.takes.filter((t) => t.id !== id) };
  });
}

export const markChar: Record<Mark, string> = { hit: 'h', early: 'e', late: 'l', miss: 'm' };
