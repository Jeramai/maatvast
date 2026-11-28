import { type Bar, parseBar } from './lyrics';

export type Drill = {
  id: string;
  level: number;
  title: string;
  minutes: number;
  bpm: number;
  beatId: string;
  lines: Bar[];
  rounds: number;
};

export type Level = {
  n: number;
  title: string;
  route?: '/flows' | '/breath' | '/verse';
};

export const levels: Level[] = [
  { n: 1, title: 'Beat-gevoel' },
  { n: 2, title: 'Pocket' },
  { n: 3, title: 'Rijmen' },
  { n: 4, title: 'Flow', route: '/flows' },
  { n: 5, title: 'Adem-ladder', route: '/breath' },
  { n: 6, title: 'Verse-studio', route: '/verse' },
];

function drill(d: Omit<Drill, 'lines'> & { lines: string[] }): Drill {
  return { ...d, lines: d.lines.map(parseBar) };
}

export const drills: Drill[] = [
  drill({
    id: 'klap-24',
    level: 1,
    title: 'Klap op 2 en 4',
    minutes: 2,
    bpm: 90,
    beatId: 'late-night',
    rounds: 4,
    lines: ['. . . . klap . . . . . . . klap . . .'],
  }),
  drill({
    id: 'tel-mee',
    level: 1,
    title: 'Tel mee',
    minutes: 2,
    bpm: 90,
    beatId: 'late-night',
    rounds: 4,
    lines: ['een . . . twee . . . drie . . . vier . . .'],
  }),
  drill({
    id: 'achtsten',
    level: 1,
    title: 'Achtsten',
    minutes: 2,
    bpm: 95,
    beatId: 'late-night',
    rounds: 4,
    lines: ['ta . ta . ta . ta . ta . ta . ta . ta .'],
  }),
  drill({
    id: 'op-de-snare',
    level: 2,
    title: 'Op de snare',
    minutes: 3,
    bpm: 140,
    beatId: 'bounce',
    rounds: 2,
    lines: [
      "Ik kom bin-nen en ze kij-ken, ja ik doe het weer . (let's) (go!)",
      "Kof-fie in m'n hand, . ik ben de baas van de sfeer . . .",
    ],
  }),
  drill({
    id: 'ta-ka',
    level: 2,
    title: 'Ta-ka-ta-ka',
    minutes: 2,
    bpm: 100,
    beatId: 'late-night',
    rounds: 4,
    lines: ['ta ka ta ka ta ka ta ka ta ka ta ka ta ka ta ka'],
  }),
  drill({
    id: 'boodschappen',
    level: 2,
    title: 'Boodschappenlijst',
    minutes: 4,
    bpm: 140,
    beatId: 'bounce',
    rounds: 1,
    lines: [
      'Ik . haal . brood . . . en . een . kaas . . .',
      'Pak . de . melk . . . en . de . thee . . .',
      'Een . paar . ap-pels . . en . wat . rijst . . .',
      'Kof-fie, sui-ker, brood en kaas, . . . . . klaar . . .',
    ],
  }),
  drill({
    id: 'na-de-pauze',
    level: 2,
    title: 'Na de pauze',
    minutes: 3,
    bpm: 130,
    beatId: 'late-night',
    rounds: 2,
    lines: [
      '. . ik be-gin wat la-ter . . maar ik land . . .',
      '. . weer een stuk-je stil-te, . . dan kom ik er-in .',
    ],
  }),
  drill({
    id: 'dubbeltijd',
    level: 2,
    title: 'Dubbeltijd',
    minutes: 3,
    bpm: 120,
    beatId: 'snare-rush',
    rounds: 2,
    lines: [
      'Ik ben snel, ik ben scherp, ik ben al-tijd op de tel, . . .',
      'Kijk naar mij, ik ga door, en ik doe het . heel goed . . .',
    ],
  }),
];

export function drillById(id: string): Drill | undefined {
  return drills.find((d) => d.id === id);
}

export function sessionBars(d: Drill): Bar[] {
  return Array.from({ length: d.lines.length * d.rounds }, (_, i) => d.lines[i % d.lines.length]);
}
