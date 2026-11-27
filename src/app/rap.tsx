import { useLocalSearchParams, useRouter } from 'expo-router';

import { RunScreen } from '@/components/run-screen';
import { FREE_TEMPO, freeLines } from '@/data/free';
import { useStore } from '@/store/store';

export default function Rap() {
  const { mode, id } = useLocalSearchParams<{ mode: 'song' | 'verse'; id?: string }>();
  const router = useRouter();
  const tempo = useStore((s) => s.tempo.free) ?? FREE_TEMPO;
  const tick = useStore((s) => s.tick);
  const song = useStore((s) => s.songs.find((x) => x.id === id));
  const verse = useStore((s) => s.verse);
  const kind = mode === 'song' ? 'rhyme' : 'verse';
  const lines = freeLines(kind === 'rhyme' ? (song?.lines ?? []) : verse);

  return (
    <RunScreen
      key={`${tempo.beatId}-${tempo.bpm}-${tick}`}
      tempoKey="free"
      kicker={kind === 'rhyme' ? song?.album.trim() || 'Nummer' : 'Level 5'}
      lines={lines}
      config={{
        kind,
        refId: kind === 'rhyme' ? (song?.id ?? 'song') : kind,
        title: kind === 'rhyme' ? (song?.title ?? 'Nummer') : 'Mijn verse',
        lyrics: null,
        backing: { beatId: tempo.beatId, bpm: tempo.bpm, tick, countIn: true, bars: lines.length },
        onSaved: (takeId) => router.replace(`/result/${takeId}`),
      }}
    />
  );
}
