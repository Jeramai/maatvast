import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Button, Header, RoundButton, Segmented } from '@/components/ui';
import { useWordSheet } from '@/components/word-sheet';
import { blockedFor } from '@/data/blocks';
import { byWord, rhymeMap } from '@/data/rhyme-map';
import { toggleWord } from '@/data/songs';
import { BAR_FIT, countSyllables, lastWord } from '@/data/syllables';
import { analyzeWord, findRhymes } from '@/data/words';
import { markNoRhyme, updateSong, useStore } from '@/store/store';
import { color, font, rhymeColors } from '@/theme';

const MAX_LINES = 400;
const SUGGESTIONS = 18;

function rhymesWith(line: string, other: string | undefined, noRhyme: string[]): boolean {
  const a = lastWord(line);
  const b = lastWord(other ?? '');
  if (!a || !b || a === b || blockedFor(noRhyme, a).has(b)) return false;
  const x = analyzeWord(a);
  const y = analyzeWord(b);
  return x.key === y.key || x.vowels === y.vowels;
}

function suggestions(line: string | undefined, blocked: Set<string>): { word: string; tier: 'double' | 'perfect' | 'vowel' }[] {
  if (!line?.trim()) return [];
  const r = findRhymes(line, SUGGESTIONS, blocked);
  const seen = new Set<string>();
  const out: { word: string; tier: 'double' | 'perfect' | 'vowel' }[] = [];
  const add = (words: string[], tier: 'double' | 'perfect' | 'vowel') =>
    words.forEach((word) => {
      if (seen.has(word) || out.length >= SUGGESTIONS) return;
      seen.add(word);
      out.push({ word, tier });
    });
  add(r.double.slice(0, 6), 'double');
  add(r.perfect, 'perfect');
  add(r.vowel, 'vowel');
  return out;
}

export default function SongEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const song = useStore((s) => s.songs.find((x) => x.id === id));
  const noRhyme = useStore((s) => s.noRhyme);
  const [active, setActive] = useState(0);
  const [focusAt, setFocusAt] = useState<number | null>(null);
  const [view, setView] = useState<'text' | 'map'>('text');
  const sheet = useWordSheet();
  const inputs = useRef<(ComponentRef<typeof TextInput> | null)[]>([]);

  useEffect(() => {
    if (focusAt === null) return;
    inputs.current[focusAt]?.focus();
  }, [focusAt]);

  if (!song) return <Redirect href="/songs" />;

  const lines = song.lines.length > 0 ? song.lines : [''];
  const base = active > 0 ? lines[active - 1] : undefined;
  const baseWord = lastWord(base ?? '');
  const words = suggestions(base, blockedFor(noRhyme, baseWord));

  const setLines = (next: string[]) => updateSong(song.id, { lines: next });
  const setLine = (i: number, text: string) => setLines(lines.map((l, j) => (j === i ? text : l)));
  const insertAfter = (i: number) => {
    if (lines.length >= MAX_LINES) return;
    setLines([...lines.slice(0, i + 1), '', ...lines.slice(i + 1)]);
    setActive(i + 1);
    setFocusAt(i + 1);
  };
  const remove = (i: number) => {
    if (lines.length <= 1) return;
    const at = Math.max(0, i - 1);
    setLines(lines.filter((_, j) => j !== i));
    setActive(at);
    setFocusAt(at);
  };
  const addWord = (word: string) => {
    const line = lines[active] ?? '';
    setLine(active, line.trim() ? `${line.trim()} ${word}` : word);
  };
  const edit = (i: number) => {
    setView('text');
    setActive(i);
    setFocusAt(i);
  };
  const toggleBank = (word: string) => updateSong(song.id, (s) => ({ bank: toggleWord(s.bank, word) }));
  const menu = (word: string) =>
    sheet(word, [
      { label: song.bank.includes(word) ? 'Niet bewaren' : 'Bewaar', onPress: () => toggleBank(word) },
      { label: 'Rijmt niet', danger: true, onPress: () => markNoRhyme(baseWord, word) },
    ]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <Header
          onBack={() => router.back()}
          title={song.album.trim() || 'Nummer'}
          right={<RoundButton icon="search" label="Rijmzoeker" onPress={() => router.push({ pathname: '/finder', params: { song: song.id } })} />}
        />
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.meta}>
            <TextInput
              value={song.title}
              onChangeText={(t) => updateSong(song.id, { title: t })}
              placeholder="Titel"
              placeholderTextColor={color.faint}
              style={styles.titleInput}
            />
            <TextInput
              value={song.album}
              onChangeText={(t) => updateSong(song.id, { album: t })}
              placeholder="Album"
              placeholderTextColor={color.faint}
              style={styles.albumInput}
            />
          </View>
          <Segmented<'text' | 'map'>
            options={[
              { value: 'text', label: 'Tekst' },
              { value: 'map', label: 'Rijmkaart' },
            ]}
            value={view}
            onChange={setView}
          />
          {view === 'map' ? (
            <View style={styles.map}>
              {rhymeMap(lines).map((row, i) => (
                <Pressable key={i} accessibilityRole="button" onPress={() => edit(i)} style={styles.mapRow}>
                  <Text style={styles.lineNo}>{i + 1}</Text>
                  <Text style={styles.mapLine}>
                    {byWord(row).map((token, j) => (
                      <Text key={j} onPress={() => edit(i)} onLongPress={token.word ? () => sheet(token.word ?? '') : undefined}>
                        {token.parts.map((seg, k) =>
                          seg.group === null ? (
                            seg.text
                          ) : (
                            <Text key={k} style={[styles.mapMark, { backgroundColor: rhymeColors[seg.group % rhymeColors.length] }]}>
                              {seg.text}
                            </Text>
                          ),
                        )}
                      </Text>
                    ))}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <>
              <View style={styles.lines}>
                {lines.map((line, i) => {
                  const on = i === active;
                  const count = countSyllables(line);
                  const rhymesOk = rhymesWith(line, lines[i - 1], noRhyme) || rhymesWith(line, lines[i + 1], noRhyme);
                  const fits = count >= BAR_FIT.min && count <= BAR_FIT.max;
                  const off = line.trim() !== '' && !fits;
                  return (
                    <View key={i} style={[styles.line, on && styles.lineOn]}>
                      <Text style={[styles.lineNo, rhymesOk && { color: color.lime }]}>{i + 1}</Text>
                      <TextInput
                        ref={(r) => {
                          inputs.current[i] = r;
                        }}
                        value={line}
                        onChangeText={(t) => setLine(i, t)}
                        onFocus={() => setActive(i)}
                        onSubmitEditing={() => insertAfter(i)}
                        onKeyPress={(e) => {
                          if (e.nativeEvent.key === 'Backspace' && line === '') remove(i);
                        }}
                        submitBehavior="submit"
                        returnKeyType="next"
                        placeholder="Schrijf een regel"
                        placeholderTextColor={color.faint}
                        multiline
                        autoCorrect={false}
                        spellCheck={false}
                        style={styles.input}
                      />
                      <Text accessibilityLabel={`${count} lettergrepen`} style={[styles.count, fits && { color: color.lime }, off && { color: color.late }]}>
                        {count}
                      </Text>
                      {on && lines.length > 1 && (
                        <Pressable accessibilityRole="button" accessibilityLabel="Regel wissen" hitSlop={8} onPress={() => remove(i)}>
                          <Icon name="trash" size={18} color={color.faint} />
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </View>
              {song.bank.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Bewaard</Text>
                  <View style={styles.words}>
                    {song.bank.map((word) => (
                      <Pressable
                        key={word}
                        accessibilityRole="button"
                        onPress={() => addWord(word)}
                        onLongPress={() => sheet(word, [{ label: 'Niet bewaren', danger: true, onPress: () => toggleBank(word) }])}
                        style={({ pressed }) => [styles.word, styles.wordDouble, pressed && styles.wordOn]}
                      >
                        <Text style={styles.wordText}>{word}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}
              {words.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Rijmt op {baseWord}</Text>
                  <View style={styles.words}>
                    {words.map(({ word, tier }) => (
                      <Pressable
                        key={word}
                        accessibilityRole="button"
                        onPress={() => addWord(word)}
                        onLongPress={() => menu(word)}
                        style={({ pressed }) => [styles.word, tier === 'double' && styles.wordDouble, tier === 'vowel' && styles.wordVowel, pressed && styles.wordOn]}
                      >
                        <Text style={[styles.wordText, tier === 'vowel' && { color: color.muted }]}>{word}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}
            </>
          )}
        </ScrollView>
        <View style={styles.actions}>
          <Button label="Nieuwe regel" variant="outline" disabled={lines.length >= MAX_LINES} onPress={() => insertAfter(lines.length - 1)} style={styles.action} />
          <Button label="Rap het" onPress={() => router.push({ pathname: '/rap', params: { mode: 'song', id: song.id } })} style={styles.action} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20 },
  fill: { flex: 1, gap: 16 },
  body: { gap: 22, paddingTop: 6, paddingBottom: 12 },
  meta: { gap: 4 },
  titleInput: { padding: 0, fontFamily: font.display, fontSize: 26, lineHeight: 32, color: color.text },
  albumInput: { padding: 0, fontFamily: font.semibold, fontSize: 15, lineHeight: 22, color: color.muted },
  lines: { gap: 10 },
  map: { gap: 14, paddingVertical: 4 },
  mapRow: { flexDirection: 'row', gap: 12 },
  mapLine: { flex: 1, fontFamily: font.medium, fontSize: 18, lineHeight: 28, color: color.text },
  mapMark: { color: color.bg, fontFamily: font.bold },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 16, backgroundColor: color.card },
  lineOn: { padding: 12, borderWidth: 2, borderColor: color.lime },
  lineNo: { width: 18, fontFamily: font.bold, fontSize: 14, lineHeight: 24, color: color.faint },
  input: { flex: 1, padding: 0, fontFamily: font.medium, fontSize: 17, lineHeight: 24, color: color.text },
  count: { fontFamily: font.semibold, fontSize: 13, lineHeight: 24, color: color.muted },
  section: { gap: 12 },
  sectionTitle: { fontFamily: font.semibold, fontSize: 15, color: color.muted },
  words: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  word: { height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: color.card, justifyContent: 'center' },
  wordOn: { backgroundColor: color.lime },
  wordDouble: { borderWidth: 2, borderColor: color.lime },
  wordVowel: { backgroundColor: 'transparent', borderWidth: 1, borderColor: color.outline },
  wordText: { fontFamily: font.semibold, fontSize: 16, color: color.text },
  actions: { flexDirection: 'row', gap: 12 },
  action: { flex: 1 },
});
