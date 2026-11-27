import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Header } from '@/components/ui';
import { dueWords } from '@/data/learn';
import { meaning } from '@/data/meanings';
import { findRhymes } from '@/data/words';
import { dayKey } from '@/store/days';
import { learnAgain, learnKnown, useStore } from '@/store/store';
import { color, font } from '@/theme';

const RHYMES = 4;

export default function Review() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const learn = useStore((s) => s.learn);
  const [session] = useState(() => dueWords(learn, dayKey(new Date())).map((l) => l.word));
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(false);
  const word = session[at];
  const found = word ? meaning(word) : null;

  const next = (known: boolean) => {
    if (known) learnKnown(word);
    else learnAgain(word);
    setShown(false);
    setAt(at + 1);
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <Header onBack={() => router.back()} kicker={word ? `${at + 1} / ${session.length}` : undefined} title="Woorden" />
      {word ? (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel="Toon betekenis" disabled={shown} onPress={() => setShown(true)} style={styles.card}>
            <Text style={styles.word}>{word}</Text>
            {shown ? (
              <View style={styles.answer}>
                {found?.base && <Text style={styles.base}>vorm van {found.base}</Text>}
                <Text style={styles.meaning}>{found?.text ?? 'Geen betekenis gevonden.'}</Text>
                <Text style={styles.rhymes}>{findRhymes(word, RHYMES).perfect.join('  ·  ')}</Text>
              </View>
            ) : (
              <Text style={styles.hint}>Tik voor de betekenis</Text>
            )}
          </Pressable>
          {shown && (
            <View style={styles.actions}>
              <Button label="Nog niet" variant="outline" onPress={() => next(false)} style={styles.action} />
              <Button label="Ken ik" onPress={() => next(true)} style={styles.action} />
            </View>
          )}
        </>
      ) : (
        <View style={styles.card}>
          <Text style={styles.doneTitle}>{session.length > 0 ? 'Klaar voor vandaag' : 'Geen woorden'}</Text>
          <Text style={styles.hint}>
            {learn.length > 0 ? `${learn.length} woorden op je lijst` : 'Houd een woord lang ingedrukt om het te leren.'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20, gap: 20 },
  card: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 24, borderRadius: 24, backgroundColor: color.panel },
  word: { fontFamily: font.display, fontSize: 44, lineHeight: 52, color: color.text, textAlign: 'center' },
  answer: { alignItems: 'center', gap: 10 },
  base: { fontFamily: font.semibold, fontSize: 15, color: color.muted },
  meaning: { fontFamily: font.medium, fontSize: 20, lineHeight: 28, color: color.text, textAlign: 'center' },
  rhymes: { fontFamily: font.semibold, fontSize: 15, lineHeight: 22, color: color.lime, textAlign: 'center', paddingTop: 8 },
  hint: { fontFamily: font.medium, fontSize: 15, lineHeight: 22, color: color.muted, textAlign: 'center' },
  doneTitle: { fontFamily: font.display, fontSize: 26, color: color.text, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12 },
  action: { flex: 1 },
});
