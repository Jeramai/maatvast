import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Header } from '@/components/ui';
import { useWordSheet } from '@/components/word-sheet';
import { blockedFor } from '@/data/blocks';
import { newWords } from '@/data/meanings';
import { lastWord } from '@/data/syllables';
import { findRhymes, judge, sprintWord, type Verdict } from '@/data/words';
import { addSprint, learnAdd, markNoRhyme, useStore } from '@/store/store';
import { color, font } from '@/theme';

const SECONDS = 60;
const MISSED = 12;

type Found = { word: string; verdict: 'rhyme' | 'double' | 'near' };

const verdictText: Record<Verdict, string> = {
  rhyme: 'Raak',
  double: 'Dubbel rijm',
  near: 'Bijna-rijm',
  used: 'Al gehad',
  same: 'Zelfde woord',
  unknown: 'Ken ik niet',
  miss: 'Rijmt niet',
};

export default function Sprint() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [word, setWord] = useState(() => sprintWord());
  const noRhyme = useStore((s) => s.noRhyme);
  const blocked = blockedFor(noRhyme, word);
  const sheet = useWordSheet();
  const [phase, setPhase] = useState<'ready' | 'running' | 'done'>('ready');
  const [found, setFound] = useState<Found[]>([]);
  const [text, setText] = useState('');
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [left, setLeft] = useState(SECONDS);
  const startedAt = useRef(0);
  const foundRef = useRef<Found[]>([]);

  useEffect(() => {
    if (phase !== 'running') return;
    const id = setInterval(() => {
      const remain = Math.max(0, SECONDS - Math.floor((Date.now() - startedAt.current) / 1000));
      setLeft(remain);
      if (remain > 0) return;
      clearInterval(id);
      Keyboard.dismiss();
      addSprint({ date: new Date().toISOString(), word, score: foundRef.current.length });
      learnAdd(newWords(findRhymes(word, MISSED + foundRef.current.length).perfect.filter((w) => !foundRef.current.some((f) => f.word === w))));
      setPhase('done');
    }, 200);
    return () => clearInterval(id);
  }, [phase, word]);

  const start = () => {
    foundRef.current = [];
    setFound([]);
    setVerdict(null);
    setText('');
    setLeft(SECONDS);
    startedAt.current = Date.now();
    setPhase('running');
  };

  const next = () => {
    setWord(sprintWord(Math.random, [word]));
    setPhase('ready');
  };

  const submit = () => {
    const typed = lastWord(text);
    if (!typed) return;
    const v = judge(word, typed, found.map((f) => f.word), blocked);
    setVerdict(v);
    setText('');
    if (v !== 'rhyme' && v !== 'double' && v !== 'near') return;
    const list = [{ word: typed, verdict: v }, ...found];
    foundRef.current = list;
    setFound(list);
  };

  const good = verdict === 'rhyme' || verdict === 'double' || verdict === 'near';
  const missed = phase === 'done' ? findRhymes(word, MISSED + found.length, blocked).perfect.filter((w) => !found.some((f) => f.word === w)).slice(0, MISSED) : [];

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <Header onBack={() => router.back()} back="close" kicker="Level 3" title="Rijmsprint" />
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.target}>
            <Text style={styles.targetWord}>{word}</Text>
            {phase === 'running' && (
              <View style={styles.stats}>
                <Text style={[styles.clock, left <= 10 && { color: color.late }]}>{left}</Text>
                <Text style={styles.score}>{found.length}</Text>
              </View>
            )}
            {phase === 'done' && <Text style={styles.result}>{found.length === 1 ? '1 rijm' : `${found.length} rijmen`}</Text>}
          </View>

          {phase === 'running' && (
            <View style={styles.entry}>
              <TextInput
                autoFocus
                value={text}
                onChangeText={setText}
                onSubmitEditing={submit}
                submitBehavior="submit"
                returnKeyType="next"
                autoCapitalize="none"
                autoCorrect={false}
                spellCheck={false}
                placeholder="Typ een rijm"
                placeholderTextColor={color.faint}
                style={styles.input}
              />
              {verdict && <Text style={[styles.verdict, { color: good ? color.lime : color.late }]}>{verdictText[verdict]}</Text>}
            </View>
          )}

          {found.length > 0 && (
            <View style={styles.words}>
              {found.map((f) => (
                <Text key={f.word} onLongPress={() => sheet(f.word)} style={[styles.word, f.verdict === 'double' && styles.double, f.verdict === 'near' && styles.near]}>
                  {f.word}
                </Text>
              ))}
            </View>
          )}

          {missed.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Gemist</Text>
              <View style={styles.words}>
                {missed.map((w) => (
                  <Text
                    key={w}
                    onLongPress={() => sheet(w, [{ label: 'Rijmt niet', danger: true, onPress: () => markNoRhyme(word, w) }])}
                    style={[styles.word, styles.missed]}
                  >
                    {w}
                  </Text>
                ))}
              </View>
            </View>
          )}
        </ScrollView>

        {phase === 'ready' && (
          <View style={styles.actions}>
            <Button label="Ander woord" variant="outline" onPress={next} style={styles.action} />
            <Button label={`Start ${SECONDS} sec`} icon="play" onPress={start} style={styles.action} />
          </View>
        )}
        {phase === 'done' && (
          <View style={styles.actions}>
            <Button label="Klaar" variant="outline" onPress={() => router.back()} style={styles.action} />
            <Button label="Volgend woord" onPress={next} style={styles.action} />
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20 },
  fill: { flex: 1, gap: 16 },
  body: { gap: 20, paddingTop: 8, paddingBottom: 12 },
  target: { alignItems: 'center', gap: 12, paddingVertical: 28, paddingHorizontal: 16, borderRadius: 20, backgroundColor: color.panel },
  targetWord: { fontFamily: font.display, fontSize: 44, lineHeight: 52, color: color.text },
  stats: { flexDirection: 'row', gap: 40 },
  clock: { fontFamily: font.display, fontSize: 28, color: color.muted, fontVariant: ['tabular-nums'] },
  score: { fontFamily: font.display, fontSize: 28, color: color.lime, fontVariant: ['tabular-nums'] },
  result: { fontFamily: font.display, fontSize: 24, color: color.lime },
  entry: { gap: 8 },
  input: { height: 60, paddingHorizontal: 18, borderRadius: 16, borderWidth: 2, borderColor: color.lime, backgroundColor: color.card, fontFamily: font.semibold, fontSize: 20, color: color.text },
  verdict: { fontFamily: font.bold, fontSize: 15, marginLeft: 4 },
  section: { gap: 12 },
  sectionTitle: { fontFamily: font.semibold, fontSize: 15, color: color.muted },
  words: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  word: { height: 40, lineHeight: 40, paddingHorizontal: 14, borderRadius: 20, overflow: 'hidden', backgroundColor: color.card, fontFamily: font.semibold, fontSize: 16, color: color.text },
  double: { color: color.bg, backgroundColor: color.lime },
  near: { color: color.muted, backgroundColor: 'transparent', borderWidth: 1, borderColor: color.outline },
  missed: { backgroundColor: 'transparent', borderWidth: 1, borderColor: color.outline, color: color.muted },
  actions: { flexDirection: 'row', gap: 12 },
  action: { flex: 1 },
});
