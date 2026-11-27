import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Header, RoundButton } from '@/components/ui';
import { practiceSong } from '@/data/songs';
import { updateSong, useStore } from '@/store/store';
import { color, font } from '@/theme';

const adlibs = ["Let's go!", 'Uh!', 'Yeah!', 'Ha!'];

export default function Verse() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ song?: string }>();
  const songs = useStore((s) => s.songs);
  const song = practiceSong(songs, params.song);
  const allTakes = useStore((s) => s.takes);
  const takes = allTakes.filter((t) => t.kind === 'verse' && t.refId === song?.id);
  const [active, setActive] = useState(0);

  if (!song) return <Redirect href="/songs" />;

  const lines = song.lines.map((l, i) => ({ text: l.trim(), i })).filter((l) => l.text);
  const addAdlib = (a: string) =>
    updateSong(song.id, (s) => ({ lines: s.lines.map((l, i) => (i === active ? `${l.replace(/\s*\([^)]*\)$/, '')} (${a})` : l)) }));

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <Header
        onBack={() => router.back()}
        kicker="Level 5"
        title={song.title}
        right={<RoundButton icon="note" label="Tekst bewerken" onPress={() => router.push(`/song/${song.id}`)} />}
      />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.lines}>
          {lines.map(({ text, i }, n) => (
            <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: i === active }} onPress={() => setActive(i)} style={[styles.line, i === active && styles.lineOn]}>
              <Text style={styles.lineNo}>{n + 1}</Text>
              <Text style={styles.lineText}>{text}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ad-libs</Text>
          <View style={styles.adlibs}>
            {adlibs.map((a) => (
              <Pressable key={a} accessibilityRole="button" onPress={() => addAdlib(a)} style={({ pressed }) => [styles.adlib, pressed && { backgroundColor: color.raised }]}>
                <Text style={styles.adlibText}>{a}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
      <View style={styles.controls}>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/takes')} style={styles.side}>
          <Text style={styles.takesN}>{takes.length}</Text>
          <Text style={styles.takesLabel}>takes</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Neem op"
          onPress={() => router.push({ pathname: '/rap', params: { mode: 'verse', id: song.id } })}
          style={({ pressed }) => [styles.rec, pressed && { opacity: 0.85 }]}
        >
          <Icon name="mic" size={32} color={color.bg} />
        </Pressable>
        <View style={[styles.side, styles.sideRight]}>
          {takes[0] && (
            <Pressable accessibilityRole="button" accessibilityLabel="Laatste take" onPress={() => router.push(`/result/${takes[0].id}`)} style={styles.last}>
              <Icon name="play" size={22} color={color.text} />
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20, gap: 16 },
  body: { gap: 18, paddingBottom: 12 },
  lines: { gap: 6 },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, borderWidth: 2, borderColor: 'transparent', backgroundColor: color.card },
  lineOn: { borderColor: color.lime },
  lineNo: { width: 14, fontFamily: font.bold, fontSize: 12, lineHeight: 20, color: color.faint },
  lineText: { flex: 1, fontFamily: font.medium, fontSize: 15, lineHeight: 20, color: color.text },
  section: { gap: 10 },
  sectionTitle: { fontFamily: font.semibold, fontSize: 15, color: color.muted },
  adlibs: { flexDirection: 'row', gap: 8 },
  adlib: { flex: 1, height: 44, borderRadius: 22, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' },
  adlibText: { fontFamily: font.bold, fontStyle: 'italic', fontSize: 15, color: color.text },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  side: { width: 72 },
  sideRight: { alignItems: 'flex-end' },
  takesN: { fontFamily: font.display, fontSize: 20, color: color.text },
  takesLabel: { fontFamily: font.semibold, fontSize: 13, color: color.muted },
  rec: { width: 84, height: 84, borderRadius: 42, borderWidth: 4, borderColor: color.recRing, backgroundColor: color.rec, alignItems: 'center', justifyContent: 'center' },
  last: { width: 56, height: 56, borderRadius: 28, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' },
});
