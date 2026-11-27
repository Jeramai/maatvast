import { useLocalSearchParams, useRouter } from 'expo-router';

import { RunScreen } from '@/components/run-screen';
import { FREE_TEMPO, freeLines } from '@/data/free';
import { practiceSong } from '@/data/songs';
import { useStore } from '@/store/store';

export default function Rap() {
  const { mode, id } = useLocalSearchParams<{ mode: 'song' | 'verse'; id?: string }>();
  const router = useRouter();
  const tempo = useStore((s) => s.tempo.free) ?? FREE_TEMPO;
  const tick = useStore((s) => s.tick);
  const songs = useStore((s) => s.songs);
  const song = practiceSong(songs, id);
  const kind = mode === 'song' ? 'rhyme' : 'verse';
  const lines = freeLines(song?.lines ?? []);

  return (
    <RunScreen
      key={`${tempo.beatId}-${tempo.bpm}-${tick}`}
      tempoKey="free"
      kicker={kind === 'verse' ? 'Level 5' : song?.album.trim() || 'Nummer'}
      lines={lines}
      config={{
        kind,
        refId: song?.id ?? 'song',
        title: song?.title ?? 'Nummer',
        lyrics: null,
        backing: { beatId: tempo.beatId, bpm: tempo.bpm, tick, countIn: true, bars: lines.length },
        onSaved: (takeId) => router.replace(`/result/${takeId}`),
      }}
    />
  );
}
