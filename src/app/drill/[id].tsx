import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { RunScreen } from '@/components/run-screen';
import { drillById, levels, sessionBars } from '@/data/drills';
import { useStore } from '@/store/store';
import { color, font } from '@/theme';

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
      top={() => <Text style={styles.goal}>{drill.goal}</Text>}
    />
  );
}

const styles = StyleSheet.create({
  goal: { fontFamily: font.semibold, fontSize: 16, lineHeight: 22, color: color.text },
});
