import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { RunScreen } from '@/components/run-screen';
import { drillById, levels, sessionBars } from '@/data/drills';
import { useStore } from '@/store/store';

export default function DrillRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const drill = drillById(id);
  const tempo = useStore((s) => s.tempo[id]);
  const tick = useStore((s) => s.tick);
  if (!drill) return <Redirect href="/" />;
  const bars = sessionBars(drill);

  return (
    <RunScreen
      key={`${tempo?.beatId}-${tempo?.bpm}-${tick}`}
      tempoKey={drill.id}
      kicker={levels[drill.level - 1].title}
      lines={bars.map((b) => b.text)}
      config={{
        kind: 'drill',
        refId: drill.id,
        title: drill.title,
        lyrics: bars,
        backing: { beatId: tempo?.beatId ?? drill.beatId, bpm: tempo?.bpm ?? drill.bpm, tick, countIn: true, bars: bars.length },
        onSaved: (takeId) => router.replace(`/result/${takeId}`),
      }}
    />
  );
}
