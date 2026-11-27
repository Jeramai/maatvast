import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { TabScreen } from '@/components/tab-screen';
import { Button } from '@/components/ui';
import { type Level, levels } from '@/data/drills';
import { dueWords } from '@/data/learn';
import { currentLevel, levelCount, levelDrills, passed, sprintCount, unlocked } from '@/data/progress';
import { latestSong, newSong } from '@/data/songs';
import { dayKey } from '@/store/days';
import { addSong, useStore } from '@/store/store';
import { color, font } from '@/theme';

export default function Levels() {
  const router = useRouter();
  const best = useStore((s) => s.best);
  const current = currentLevel(best);

  return (
    <TabScreen>
      <Text style={styles.title}>Levels</Text>
      <View style={styles.list}>
        {levels.map((level) => {
          const open = unlocked(best, level.n);
          const { done, total } = levelCount(best, level.n);
          const complete = total > 0 && done === total;
          const isCurrent = level.n === current && !level.route;
          const drills = levelDrills(level.n);
          const nextDrill = drills.find((d) => !passed(best, d.id));
          const openFree = () => level.route && router.push(level.route);

          if (level.n === 3) return <RhymeLevel key={level.n} level={level} />;

          if (isCurrent) {
            return (
              <View key={level.n} style={[styles.item, styles.current]}>
                <View style={styles.row}>
                  <View style={[styles.badge, styles.badgeCurrent]}>
                    <Text style={styles.badgeText}>{level.n}</Text>
                  </View>
                  <View style={styles.text}>
                    <Text style={styles.kicker}>Level {level.n}</Text>
                    <Text style={styles.name}>{level.title}</Text>
                  </View>
                  <Text style={[styles.count, { color: color.lime }]}>
                    {done}/{total}
                  </Text>
                </View>
                <View style={styles.progress}>
                  {drills.map((d) => (
                    <View key={d.id} style={[styles.progressBar, passed(best, d.id) && { backgroundColor: color.lime }]} />
                  ))}
                </View>
                <View style={styles.drills}>
                  {drills.map((d) => (
                    <Pressable key={d.id} accessibilityRole="button" onPress={() => router.push(`/drill/${d.id}`)} style={styles.drill}>
                      <Text style={styles.drillTitle}>{d.title}</Text>
                      <Text style={[styles.drillScore, passed(best, d.id) && { color: color.lime }]}>
                        {best[d.id] === undefined ? '' : `${best[d.id]}%`}
                      </Text>
                      <Icon name="next" size={18} color={color.muted} />
                    </Pressable>
                  ))}
                </View>
                {nextDrill && <Button label="Verder" onPress={() => router.push(`/drill/${nextDrill.id}`)} />}
              </View>
            );
          }

          return (
            <Pressable
              key={level.n}
              accessibilityRole="button"
              accessibilityState={{ disabled: !open }}
              disabled={!open}
              onPress={level.route ? openFree : () => router.push(`/drill/${drills[0].id}`)}
              style={[styles.item, styles.row, !open && styles.locked]}
            >
              <View style={[styles.badge, complete && styles.badgeDone, !open && styles.badgeLocked]}>
                {complete && <Icon name="check" size={22} color={color.bg} strokeWidth={3} />}
                {!complete && !open && <Icon name="lock" size={20} color={color.faint} />}
                {!complete && open && <Text style={[styles.badgeText, { color: color.text }]}>{level.n}</Text>}
              </View>
              <View style={styles.text}>
                <Text style={[styles.kicker, !open && { color: color.faint }]}>Level {level.n}</Text>
                <Text style={[styles.name, !open && { color: color.muted }]}>{level.title}</Text>
              </View>
              {total > 0 && (
                <Text style={styles.count}>
                  {done}/{total}
                </Text>
              )}
              {open && level.route && <Icon name="next" size={20} color={color.muted} />}
            </Pressable>
          );
        })}
      </View>
    </TabScreen>
  );
}

const rhymeTools = [
  { route: '/lane', title: 'Rijmbaan' },
  { route: '/sprint', title: 'Rijmsprint' },
  { route: '/finder', title: 'Rijmzoeker' },
] as const;

function RhymeLevel({ level }: { level: Level }) {
  const router = useRouter();
  const sprints = useStore((s) => s.sprints);
  const songs = useStore((s) => s.songs);
  const learn = useStore((s) => s.learn);
  const due = dueWords(learn, dayKey(new Date())).length;
  const { done, total } = sprintCount(sprints.map((s) => s.score));
  const openSong = () => {
    const song = latestSong(songs) ?? newSong();
    if (!songs.includes(song)) addSong(song);
    router.push(`/song/${song.id}`);
  };
  const complete = done === total;

  return (
    <View style={[styles.item, styles.current, complete && { borderColor: color.outline }]}>
      <View style={styles.row}>
        <View style={[styles.badge, complete ? styles.badgeDone : styles.badgeCurrent]}>
          {complete ? <Icon name="check" size={22} color={color.bg} strokeWidth={3} /> : <Text style={styles.badgeText}>{level.n}</Text>}
        </View>
        <View style={styles.text}>
          <Text style={styles.kicker}>Level {level.n}</Text>
          <Text style={styles.name}>{level.title}</Text>
        </View>
        <Text style={[styles.count, { color: color.lime }]}>
          {done}/{total}
        </Text>
      </View>
      <View style={styles.progress}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.progressBar, i < done && { backgroundColor: color.lime }]} />
        ))}
      </View>
      <View style={styles.drills}>
        {rhymeTools.map((t) => (
          <Pressable key={t.route} accessibilityRole="button" onPress={() => router.push(t.route)} style={styles.drill}>
            <Text style={styles.drillTitle}>{t.title}</Text>
            <Icon name="next" size={18} color={color.muted} />
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" onPress={openSong} style={styles.drill}>
          <Text style={styles.drillTitle}>Rijmketen</Text>
          <Icon name="next" size={18} color={color.muted} />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/review')} style={styles.drill}>
          <Text style={styles.drillTitle}>Woorden</Text>
          {due > 0 && <Text style={styles.drillScore}>{due}</Text>}
          <Icon name="next" size={18} color={color.muted} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 34, letterSpacing: -0.5, color: color.text },
  list: { gap: 12 },
  item: { padding: 16, borderRadius: 18, backgroundColor: color.card },
  current: { padding: 14, gap: 14, borderWidth: 2, borderColor: color.lime },
  locked: { backgroundColor: color.cardMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  badge: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: color.raised },
  badgeCurrent: { backgroundColor: 'transparent', borderWidth: 3, borderColor: color.lime },
  badgeDone: { backgroundColor: color.lime },
  badgeLocked: { backgroundColor: color.sunk },
  badgeText: { fontFamily: font.display, fontSize: 20, color: color.lime },
  text: { flex: 1, gap: 2 },
  kicker: { fontFamily: font.semibold, fontSize: 13, color: color.muted },
  name: { fontFamily: font.bold, fontSize: 18, color: color.text },
  count: { fontFamily: font.semibold, fontSize: 14, color: color.muted },
  progress: { flexDirection: 'row', gap: 6 },
  progressBar: { flex: 1, height: 6, borderRadius: 3, backgroundColor: color.outline },
  drills: { gap: 2 },
  drill: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 44 },
  drillTitle: { flex: 1, fontFamily: font.semibold, fontSize: 15, color: color.text },
  drillScore: { fontFamily: font.bold, fontSize: 14, color: color.muted },
});
