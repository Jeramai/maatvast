import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { RunScreen } from '@/components/run-screen';
import { FLOW_TEMPO, flowBars, flowById, flowLines } from '@/data/flows';
import { useStore } from '@/store/store';

export default function FlowRap() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const flow = flowById(id);
  const saved = useStore((s) => s.flowLines[id]);
  const tempo = useStore((s) => s.tempo[id]) ?? FLOW_TEMPO;
  const tick = useStore((s) => s.tick);
  if (!flow) return <Redirect href="/flows" />;
  const bars = flowBars(flowLines(saved, flow), flow);
  if (bars.length === 0) return <Redirect href={`/flow/${flow.id}`} />;

  return (
    <RunScreen
      key={`${tempo.beatId}-${tempo.bpm}-${tick}`}
      tempoKey={flow.id}
      kicker="Level 4"
      lines={bars.map((b) => b.text)}
      config={{
        kind: 'flow',
        refId: flow.id,
        title: flow.title,
        lyrics: bars,
        backing: { beatId: tempo.beatId, bpm: tempo.bpm, tick, countIn: true, bars: bars.length },
        onSaved: (takeId) => router.replace(`/result/${takeId}`),
      }}
    />
  );
}
