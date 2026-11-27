import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { RunScreen } from '@/components/run-screen';
import { cycle, FREE_TEMPO, RUNGS } from '@/data/free';
import { practiceSong } from '@/data/songs';
import { useStore } from '@/store/store';
import { color, font } from '@/theme';

export default function Breath() {
  const router = useRouter();
  const { song: songId } = useLocalSearchParams<{ song?: string }>();
  const rung = useStore((s) => s.breathRung);
  const songs = useStore((s) => s.songs);
  const song = practiceSong(songs, songId);
  const tempo = useStore((s) => s.tempo.free) ?? FREE_TEMPO;
  const tick = useStore((s) => s.tick);
  const last = useStore((s) => s.takes.find((t) => t.kind === 'breath'));
  const bars = RUNGS[rung];
  const lines = cycle(song?.lines ?? [], bars);
  const lastBreath = last?.breaths[0];

  return (
    <RunScreen
      key={`${rung}-${tempo.beatId}-${tempo.bpm}-${tick}`}
      tempoKey="free"
      kicker={song?.title ?? 'Level 4'}
      lines={lines}
      config={{
        kind: 'breath',
        refId: `breath-${bars}`,
        title: 'Adem-ladder',
        lyrics: null,
        backing: { beatId: tempo.beatId, bpm: tempo.bpm, tick, countIn: true, bars },
        onSaved: (takeId) => router.replace(`/result/${takeId}`),
      }}
      top={(line) => (
        <View style={styles.top}>
          <View style={styles.ladder}>
            {RUNGS.map((r, i) => {
              const done = i < rung;
              const now = i === rung;
              return (
                <View key={r} style={[styles.rung, done && styles.rungDone, now && styles.rungNow]}>
                  <Text style={[styles.rungN, { color: (done && color.bg) || (now && color.lime) || color.faint }]}>{r}</Text>
                  <Text style={[styles.rungLabel, { color: (done && color.bg) || (now && color.lime) || color.faint }]}>regels</Text>
                </View>
              );
            })}
          </View>
          <View style={styles.progressRow}>
            <Text style={styles.progressBig}>
              {Math.max(0, line + 1)}
              <Text style={{ color: color.faint }}> / {bars}</Text>
            </Text>
          </View>
          <View style={styles.progress}>
            {Array.from({ length: bars }, (_, i) => (
              <View key={i} style={[styles.progressBar, i <= line && { backgroundColor: color.lime }]} />
            ))}
          </View>
          {last && line < 0 && (
            <View style={[styles.lastBox, lastBreath === undefined && { backgroundColor: color.limeBg }]}>
              <Icon name="wind" size={20} color={lastBreath === undefined ? color.lime : color.lateText} />
              <Text style={[styles.lastText, lastBreath === undefined && { color: color.lime }]}>
                {lastBreath === undefined ? 'Vorige poging: geen adem' : `Vorige poging: adem na regel ${lastBreath + 1}`}
              </Text>
            </View>
          )}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  top: { gap: 14 },
  ladder: { flexDirection: 'row', gap: 8 },
  rung: { flex: 1, height: 64, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: color.cardMuted },
  rungDone: { backgroundColor: color.lime },
  rungNow: { backgroundColor: color.card, borderWidth: 2, borderColor: color.lime },
  rungN: { fontFamily: font.display, fontSize: 22, lineHeight: 24 },
  rungLabel: { fontFamily: font.bold, fontSize: 12 },
  progressRow: { flexDirection: 'row', alignItems: 'baseline' },
  progressBig: { fontFamily: font.display, fontSize: 44, lineHeight: 48, color: color.text },
  progress: { flexDirection: 'row', gap: 6 },
  progressBar: { flex: 1, height: 10, borderRadius: 5, backgroundColor: color.empty },
  lastBox: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 16, backgroundColor: color.lateBg },
  lastText: { fontFamily: font.semibold, fontSize: 15, color: color.lateText },
});
