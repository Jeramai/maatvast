import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { barSeconds } from '@/audio/synth';
import { Button, Chip, Header } from '@/components/ui';
import { useWordSheet } from '@/components/word-sheet';
import { FREE_TEMPO } from '@/data/free';
import { accuracy, type LaneWord, type Outcome } from '@/data/lane';
import { useLane } from '@/hooks/use-lane';
import { markNoRhyme, useStore } from '@/store/store';
import { color, font } from '@/theme';

const WORD_HEIGHT = 48;
const LINE_FROM_BOTTOM = 96;
const LOOKAHEAD_BARS = 1.5;

const outcomeText: Record<Outcome, string> = { hit: 'Raak', early: 'Vroeg', late: 'Laat', wrong: 'Rijmt niet', missed: 'Gemist', let: '' };
const outcomeColor: Record<Outcome, string> = { hit: color.lime, early: color.early, late: color.late, wrong: color.rec, missed: color.faint, let: color.faint };

function Falling({ word, outcome, time, line, speed }: { word: LaneWord; outcome: Outcome | undefined; time: SharedValue<number>; line: number; speed: number }) {
  const move = useAnimatedStyle(() => ({ transform: [{ translateY: line - WORD_HEIGHT / 2 - (word.time - time.value) * speed }] }));
  const judged = outcome !== undefined;
  return (
    <Animated.View style={[styles.slot, word.lane === 1 && styles.slotRight, move]}>
      <View style={[styles.word, judged && { backgroundColor: 'transparent', borderColor: outcomeColor[outcome] }]}>
        <Text style={[styles.wordText, judged && { color: outcomeColor[outcome] }]}>{word.word}</Text>
      </View>
    </Animated.View>
  );
}

function HitLine({ time, bpm, line }: { time: SharedValue<number>; bpm: number; line: number }) {
  const pulse = useAnimatedStyle(() => {
    const beats = time.value / (60 / bpm);
    const n = Math.floor(beats);
    const fade = 1 - (beats - n);
    const snare = (((n % 4) + 4) % 4) % 2 === 1;
    return { opacity: 0.25 + 0.75 * fade * fade * fade, backgroundColor: snare ? color.lime : color.text };
  });
  return <Animated.View style={[styles.line, { top: line - 2 }, pulse]} />;
}

function Flash({ outcome, top }: { outcome: Outcome; top: number }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.set(withTiming(0, { duration: 700 }));
  }, [opacity]);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.Text style={[styles.feedback, { top, color: outcomeColor[outcome] }, fade]}>{outcomeText[outcome]}</Animated.Text>;
}

function Results({ words, done }: { words: LaneWord[]; done: (Outcome | undefined)[] }) {
  const sheet = useWordSheet();
  const missed = words.filter((_, i) => done[i] === 'missed');
  const wrong = words.filter((_, i) => done[i] === 'wrong');
  return (
    <>
      {missed.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Gemist</Text>
          <View style={styles.chips}>
            {missed.map((w) => (
              <Text
                key={w.word}
                onLongPress={() => sheet(w.word, [{ label: 'Rijmt niet', danger: true, onPress: () => markNoRhyme(w.target, w.word) }])}
                style={[styles.chip, styles.chipMissed]}
              >
                {w.word} <Text style={styles.chipTarget}>{w.target}</Text>
              </Text>
            ))}
          </View>
        </View>
      )}
      {wrong.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Rijmt niet</Text>
          <View style={styles.chips}>
            {wrong.map((w) => (
              <Text key={w.word} onLongPress={() => sheet(w.word)} style={[styles.chip, styles.chipWrong]}>
                {w.word} <Text style={styles.chipTarget}>{w.target}</Text>
              </Text>
            ))}
          </View>
        </View>
      )}
    </>
  );
}

export default function Lane() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tempo = useStore((s) => s.tempo.free) ?? FREE_TEMPO;
  const best = useStore((s) => s.laneBest);
  const game = useLane(tempo);
  const [height, setHeight] = useState(0);
  const line = height - LINE_FROM_BOTTOM;
  const speed = line / (LOOKAHEAD_BARS * barSeconds(tempo.bpm));
  const target = (game.words.find((_, i) => game.done[i] === undefined) ?? game.words.at(-1))?.target ?? '';
  const multiplier = Math.min(4, 1 + Math.floor(game.score.combo / 4));
  const close = () => {
    game.stop();
    router.back();
  };

  if (game.phase === 'running') {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
        <Header back="close" onBack={close} kicker={game.muted ? 'Zonder geluid' : `${tempo.bpm} BPM`} title="Rijmbaan" />
        <View style={styles.hud}>
          <View>
            <Text style={styles.hudLabel}>Rijm op</Text>
            <Text style={styles.target}>{target}</Text>
          </View>
          <View style={styles.hudRight}>
            <Text style={styles.points}>{game.score.points}</Text>
            <Text style={[styles.multiplier, multiplier > 1 && { color: color.lime }]}>x{multiplier}</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tik"
          onPressIn={(e) => game.tap(e.nativeEvent.timestamp)}
          onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
          style={styles.track}
        >
          <View style={styles.divider} />
          {height > 0 && (
            <>
              <HitLine time={game.time} bpm={tempo.bpm} line={line} />
              <View style={[styles.goals, { top: line - WORD_HEIGHT / 2 }]}>
                <View style={styles.goal}>
                  <Text style={styles.goalText}>2</Text>
                </View>
                <View style={styles.goal}>
                  <Text style={styles.goalText}>4</Text>
                </View>
              </View>
              {game.words.map((w, i) => (
                <Falling key={w.word} word={w} outcome={game.done[i]} time={game.time} line={line} speed={speed} />
              ))}
              {game.last && <Flash key={game.last.at} outcome={game.last.outcome} top={line + 34} />}
            </>
          )}
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <Header
        onBack={close}
        kicker="Level 3"
        title="Rijmbaan"
        right={<Chip icon="headphones" label={`${tempo.bpm} BPM`} onPress={() => router.push({ pathname: '/beats', params: { key: 'free' } })} />}
      />
      <ScrollView contentContainerStyle={styles.body}>
        {game.phase === 'done' ? (
          <>
            <View style={styles.result}>
              <Text style={styles.resultPoints}>{game.score.points}</Text>
              {game.record && <Text style={styles.record}>Nieuw record</Text>}
              <View style={styles.stats}>
                <View style={styles.stat}>
                  <Text style={styles.statN}>{accuracy(game.done)}%</Text>
                  <Text style={styles.statLabel}>goed</Text>
                </View>
                <View style={styles.stat}>
                  <Text style={styles.statN}>{game.score.best}</Text>
                  <Text style={styles.statLabel}>op rij</Text>
                </View>
                <View style={styles.stat}>
                  <Text style={styles.statN}>{game.done.filter((o) => o === 'hit').length}</Text>
                  <Text style={styles.statLabel}>op de tel</Text>
                </View>
              </View>
            </View>
            <Results words={game.words} done={game.done} />
          </>
        ) : (
          <View style={styles.result}>
            <Text style={styles.rule}>Tik als een rijm op de lijn valt.</Text>
            {best > 0 && <Text style={styles.best}>Record {best}</Text>}
          </View>
        )}
      </ScrollView>
      <Button label={game.phase === 'done' ? 'Nog een keer' : 'Start'} icon="play" onPress={game.start} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: 20, gap: 16 },
  body: { gap: 20, paddingTop: 8, paddingBottom: 12 },
  hud: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  hudLabel: { fontFamily: font.semibold, fontSize: 13, color: color.muted },
  target: { fontFamily: font.display, fontSize: 36, lineHeight: 42, color: color.text },
  hudRight: { alignItems: 'flex-end' },
  points: { fontFamily: font.display, fontSize: 28, color: color.text, fontVariant: ['tabular-nums'] },
  multiplier: { fontFamily: font.bold, fontSize: 15, color: color.muted },
  track: { flex: 1, overflow: 'hidden', borderRadius: 24, backgroundColor: color.panel },
  divider: { position: 'absolute', top: 0, bottom: 0, left: '50%', width: 1, backgroundColor: color.empty },
  line: { position: 'absolute', left: 0, right: 0, height: 4 },
  goals: { position: 'absolute', left: 0, right: 0, flexDirection: 'row' },
  goal: { flex: 1, alignItems: 'center' },
  goalText: { width: WORD_HEIGHT, height: WORD_HEIGHT, lineHeight: WORD_HEIGHT - 6, borderRadius: WORD_HEIGHT / 2, borderWidth: 3, borderColor: color.limeDim, textAlign: 'center', fontFamily: font.display, fontSize: 18, color: color.limeDim },
  slot: { position: 'absolute', top: 0, left: 0, width: '50%', alignItems: 'center' },
  slotRight: { left: '50%' },
  word: { height: WORD_HEIGHT, paddingHorizontal: 18, borderRadius: WORD_HEIGHT / 2, borderWidth: 2, borderColor: color.outline, backgroundColor: color.card, justifyContent: 'center' },
  wordText: { fontFamily: font.bold, fontSize: 19, color: color.text },
  feedback: { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: font.display, fontSize: 22 },
  result: { alignItems: 'center', gap: 12, paddingVertical: 28, paddingHorizontal: 16, borderRadius: 20, backgroundColor: color.panel },
  resultPoints: { fontFamily: font.display, fontSize: 56, lineHeight: 62, color: color.text },
  record: { fontFamily: font.bold, fontSize: 15, color: color.lime },
  stats: { flexDirection: 'row', gap: 28, paddingTop: 8 },
  stat: { alignItems: 'center', gap: 2 },
  statN: { fontFamily: font.display, fontSize: 22, color: color.text },
  statLabel: { fontFamily: font.semibold, fontSize: 13, color: color.muted },
  rule: { fontFamily: font.bold, fontSize: 20, lineHeight: 28, color: color.text, textAlign: 'center' },
  best: { fontFamily: font.semibold, fontSize: 15, color: color.muted },
  section: { gap: 12 },
  sectionTitle: { fontFamily: font.semibold, fontSize: 15, color: color.muted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { height: 40, lineHeight: 40, paddingHorizontal: 14, borderRadius: 20, overflow: 'hidden', fontFamily: font.semibold, fontSize: 16, color: color.text },
  chipMissed: { borderWidth: 1, borderColor: color.outline },
  chipWrong: { borderWidth: 1, borderColor: color.rec },
  chipTarget: { fontFamily: font.regular, fontSize: 13, color: color.faint },
});
