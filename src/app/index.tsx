import { type Href, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { TabScreen } from '@/components/tab-screen';
import { Button } from '@/components/ui';
import { levels } from '@/data/drills';
import { todaySession } from '@/data/progress';
import { dayKey, streak, week } from '@/store/days';
import { useStore } from '@/store/store';
import { color, font } from '@/theme';

type Item = { id: string; title: string; meta: string; minutes: number; href: Href; done: boolean };

export default function Today() {
  const router = useRouter();
  const best = useStore((s) => s.best);
  const days = useStore((s) => s.days);
  const goalMin = useStore((s) => s.goalMin);
  const takes = useStore((s) => s.takes);
  const tempo = useStore((s) => s.tempo);
  const sprints = useStore((s) => s.sprints);
  const today = new Date();
  const todayKey = dayKey(today);
  const doneToday = new Set(takes.filter((t) => dayKey(new Date(t.date)) === todayKey).map((t) => t.refId));
  const sprintDone = sprints.some((s) => dayKey(new Date(s.date)) === todayKey);
  const items: Item[] = [
    ...todaySession(best, goalMin).map((d) => ({
      id: d.id,
      title: d.title,
      meta: `${levels[d.level - 1].title} · ${d.minutes} min · ${tempo[d.id]?.bpm ?? d.bpm} BPM`,
      minutes: d.minutes,
      href: `/drill/${d.id}` as const,
      done: doneToday.has(d.id),
    })),
    { id: 'sprint', title: 'Rijmsprint', meta: `${levels[2].title} · 1 min`, minutes: 1, href: '/sprint', done: sprintDone },
  ];
  const nextIndex = Math.max(
    0,
    items.findIndex((d) => !d.done),
  );
  const next = items[nextIndex];
  const minutes = items.reduce((n, d) => n + d.minutes, 0);
  const count = streak(days, today);

  return (
    <TabScreen
      footer={
        next && (
          <Button size="lg" icon="play" label={`Start oefening ${nextIndex + 1}`} onPress={() => router.push(next.href)} />
        )
      }
    >
      <View style={styles.header}>
        <Text style={styles.wordmark}>MAATVAST</Text>
        <View style={styles.streak}>
          <Icon name="flame" size={18} color={color.late} />
          <Text style={styles.streakText}>{count === 1 ? '1 dag' : `${count} dagen`}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Instellingen" hitSlop={8} onPress={() => router.push('/settings')} style={styles.settings}>
          <Icon name="sliders" size={22} color={color.muted} />
        </Pressable>
      </View>

      <View style={styles.week}>
        {week(days, today).map((d) => (
          <View key={d.key} style={styles.day}>
            <Text style={[styles.dayLabel, d.today && { color: color.text, fontFamily: font.bold }]}>{d.label}</Text>
            <View style={[styles.dayDot, d.done && styles.dayDone, d.today && !d.done && styles.dayToday]}>
              {d.done && <Icon name="check" size={18} color={color.bg} strokeWidth={3} />}
            </View>
          </View>
        ))}
      </View>

      <View style={styles.titleBlock}>
        <Text style={styles.title}>Sessie van vandaag</Text>
        <Text style={styles.subtitle}>
          {minutes} min · {items.length} oefeningen
        </Text>
      </View>

      <View style={styles.list}>
        {items.map((d, i) => {
          const done = d.done;
          const now = i === nextIndex && !done;
          return (
            <Pressable
              key={d.id}
              accessibilityRole="button"
              onPress={() => router.push(d.href)}
              style={({ pressed }) => [styles.item, now && styles.itemNow, pressed && { opacity: 0.85 }]}
            >
              <View style={[styles.badge, done && styles.badgeDone, now && styles.badgeNow]}>
                {done ? (
                  <Icon name="check" size={20} color={color.bg} strokeWidth={3} />
                ) : (
                  <Text style={[styles.badgeText, now && { color: color.lime }]}>{i + 1}</Text>
                )}
              </View>
              <View style={styles.itemText}>
                <Text style={styles.itemTitle}>{d.title}</Text>
                <Text style={styles.itemMeta}>{d.meta}</Text>
              </View>
              {now && <Text style={styles.now}>Nu</Text>}
            </Pressable>
          );
        })}
      </View>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wordmark: { fontFamily: font.display, fontSize: 22, letterSpacing: -0.5, color: color.text, marginRight: 'auto' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: color.card },
  streakText: { fontFamily: font.semibold, fontSize: 14, color: color.text },
  settings: { width: 44, height: 44, marginRight: -6, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: 8 },
  dayLabel: { fontFamily: font.semibold, fontSize: 12, color: color.muted },
  dayDot: { width: 36, height: 36, borderRadius: 18, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' },
  dayDone: { backgroundColor: color.lime },
  dayToday: { backgroundColor: 'transparent', borderWidth: 2, borderColor: color.lime },
  titleBlock: { gap: 6 },
  title: { fontFamily: font.display, fontSize: 32, lineHeight: 34, letterSpacing: -0.5, color: color.text },
  subtitle: { fontFamily: font.regular, fontSize: 15, color: color.muted },
  list: { gap: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 16, backgroundColor: color.card },
  itemNow: { padding: 14, borderWidth: 2, borderColor: color.lime },
  badge: { width: 40, height: 40, borderRadius: 20, backgroundColor: color.raised, alignItems: 'center', justifyContent: 'center' },
  badgeDone: { backgroundColor: color.lime },
  badgeNow: { backgroundColor: 'transparent', borderWidth: 2, borderColor: color.lime },
  badgeText: { fontFamily: font.display, fontSize: 16, color: color.muted },
  itemText: { flex: 1, gap: 2 },
  itemTitle: { fontFamily: font.semibold, fontSize: 17, color: color.text },
  itemMeta: { fontFamily: font.regular, fontSize: 14, color: color.muted },
  now: { fontFamily: font.bold, fontSize: 13, color: color.lime },
});
