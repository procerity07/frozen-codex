import { CodexHomeCard } from '@/components/domain/BuildTheCodex';
import { useMemo, useState, type ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Brain, Calculator, CalendarDays, Check, ChevronDown, ChevronRight, Gift, Hourglass, LayoutGrid, ListChecks, Plus, Timer, Trash, TrendingUp } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { checklistTemplate } from '@/data/seed';
import { useEvents } from '@/store/useLiveData';
import { palette, radius, space, tint, type } from '@/theme';
import { Badge, Card, Chip, ChipRow, CollapsibleSection, ProgressBar, Field, IconButton, LiveDuration, Row, Screen, SectionHeader, haptic, FadeView } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { royalArmsRaceNow, todayThemes } from '@/lib/schedule';
import { todayEventRows } from '@/lib/todayEvents';
import { cycleForDate } from '@/lib/time';
import { scheduleCooldown, ensurePermission } from '@/services/notifications';
import { UpdateBanner } from '@/components/domain/UpdateBanner';
import { AutoWhatsNew, Dashboard } from '@/components/domain/Dashboard';
import { CycleWeekPicker } from '@/components/domain/CycleWeekPicker';
import { TodayEvents } from '@/components/domain/TodayEvents';
import { ExpiringSoon } from '@/components/domain/ExpiringSoon';
import { GoalsCard } from '@/components/domain/GoalsCard';
import { UpdateCastle } from '@/components/domain/UpdateCastle';
import { ALL_TOOLS, DEFAULT_FAVOURITES, MAX_FAVOURITES, findTool, type Tool } from '@/lib/toolCatalog';
import { TodayPlan } from '@/components/domain/TodayPlan';
import { useDesktop } from '@/lib/layout';
import { ago, useRecentTools } from '@/store/useRecentTools';
import { GetStarted } from '@/components/domain/GetStarted';
import { NextSteps, useNextSteps } from '@/components/domain/NextSteps';
import { EventPrepCard } from '@/components/domain/EventPrepCard';
import { KingdomBanner } from '@/components/home/KingdomBanner';


const SHORT: Record<string, string> = { 'Gift Codes': 'Codes', "Sophia's Test": 'Sophia', 'Hive Planner': 'Hive' };

type Open = 'events' | 'tasks' | 'upgrade' | null;

/**
 * Home: a short daily briefing. Four main areas (today's events, daily tasks, next upgrade, quick tools);
 * each card opens its full detail underneath, and realm details and reset timers sit in one collapsed section.
 */
export default function HomeScreen() {
  // A slow clock: lists and day changes only need updating every half minute. Countdowns tick on their own (LiveDuration).
  const now = useNow(30_000);
  const s = useAppStore(useShallow((x) => ({ aceLordAnchorWeek: x.aceLordAnchorWeek, rotationAnchorWeek: x.rotationAnchorWeek, allianceTimes: x.allianceTimes, checklist: x.checklist })));
  const events = useEvents();
  const anchors = { aceLordAnchorWeek: s.aceLordAnchorWeek, rotationAnchorWeek: s.rotationAnchorWeek };
  const [open, setOpen] = useState<Open>(null);
  const desktop = useDesktop();
  const toggle = (k: Exclude<Open, null>) => { haptic(); setOpen((o) => (o === k ? null : k)); };

  const rows = useMemo(() => todayEventRows(events, now, anchors, s.allianceTimes), [events, now, s.aceLordAnchorWeek, s.rotationAnchorWeek, s.allianceTimes]);
  const live = rows.filter((r) => r.status === 'live').length;
  const upcoming = rows.filter((r) => r.status === 'upcoming').length;
  const todayKey = now.toISOString().slice(0, 10);
  const done = s.checklist.dateKey === todayKey ? s.checklist.done : {};
  const tasks = checklistTemplate;
  const tasksDone = tasks.filter((i) => done[`main:${i.id}`]).length;
  const tasksLeft = tasks.length - tasksDone;
  const steps = useNextSteps();
  const cycle = cycleForDate(now, s.aceLordAnchorWeek);
  const themes = todayThemes(now, anchors, events);
  const rar = royalArmsRaceNow(now, events);
  const recentList = useRecentTools((x) => x.list);
  const recent = useMemo(() => recentList.map((r) => ({ t: findTool(r.label), at: r.at })).filter((r): r is { t: Tool; at: number } => !!r.t).slice(0, 3), [recentList]);
  const favs = useAppStore((x) => x.favouriteTools);
  const favsSet = useAppStore((x) => x.favouritesSet);
  const quickTools = useMemo(() => {
    const picked = (favsSet || favs.length ? favs : DEFAULT_FAVOURITES).map((l) => findTool(l)).filter((t): t is Tool => !!t).slice(0, MAX_FAVOURITES);
    return [...picked.map((t) => ({ label: t.label, short: SHORT[t.label] ?? t.label, icon: t.icon, href: t.href })), { label: 'All tools', short: 'Tools', icon: Calculator, href: '/tools' as Href }];
  }, [favs, favsSet]);

  return (
    <Screen scrollTop wide>
      <UpdateBanner />
      <AutoWhatsNew />
      <KingdomBanner />
      {/* Desktop: priorities, briefing and upgrade plan on the left; checklist, tools and recent on the right. */}
      <View style={desktop ? { flexDirection: 'row', gap: space.lg, alignItems: 'flex-start' } : undefined}>
      <View style={desktop ? { flex: 3, minWidth: 0 } : undefined}>
      <TodayPlan now={now} onChecklist={() => { haptic(); setOpen('tasks'); }}
        upgrade={steps[0] ? { title: steps[0].title, detail: steps[0].detail, onPress: () => { haptic(); setOpen('upgrade'); } } : { title: 'Set your levels for upgrade tips', detail: 'Citadel, buildings and gear', onPress: () => router.push('/tools/citadel') }} />
      <GetStarted />
      <ExpiringSoon rows={rows} now={now} />
      <GoalsCard />
      <CodexHomeCard />
      <UpdateCastle />
      <Row style={{ justifyContent: 'space-between', alignItems: 'center', marginTop: space.md }}>
        <Text style={type.title}>Your daily briefing</Text>
        <Text style={[type.body, { color: palette.cyan }]}>{cycle} week</Text>
      </Row>

      <BriefCard icon={CalendarDays} iconColor={palette.gold} title="Today's events" open={open === 'events'} onPress={() => toggle('events')}>
        <Text style={type.bodySecondary}>See what's happening and what to prepare for.</Text>
        <Row gap={space.sm} style={{ marginTop: space.sm, flexWrap: 'wrap' }}>
          <Pill label={`${live} event${live === 1 ? '' : 's'} live`} color={palette.success} />
          <Pill label={`${upcoming} upcoming`} color={palette.cyan} />
        </Row>
      </BriefCard>
      {open === 'events' ? <FadeView><TodayEvents now={now} /><EventPrepCard now={now} /></FadeView> : null}

      {desktop ? null : <BriefCard icon={ListChecks} iconColor={palette.cyan} title="Daily tasks" right={<Text style={[type.heading, { color: tasksLeft ? palette.gold : palette.success }]}>{`${tasksDone}/${tasks.length}`}</Text>} open={open === 'tasks'} onPress={() => toggle('tasks')}>
        <ProgressBar ratio={tasks.length ? tasksDone / tasks.length : 0} color={tasksLeft ? palette.gold : palette.success} />
        <Text style={[type.bodySecondary, { marginTop: space.sm }]}>{tasksLeft ? `${tasksLeft} task${tasksLeft === 1 ? '' : 's'} remaining before reset` : 'All done for today'}</Text>
      </BriefCard>}
      {!desktop && open === 'tasks' ? <FadeView><DailyChecklist now={now} /></FadeView> : null}

      <BriefCard icon={TrendingUp} iconColor={palette.success} title="Your next upgrade" open={open === 'upgrade'} onPress={() => toggle('upgrade')}>
        <Text style={type.bodySecondary}>{steps[0]?.title ?? 'Enter your Citadel, building and equipment levels to see your next upgrade.'}</Text>
        {steps[0] ? <Text style={[type.caption, { marginTop: 4 }]}>{steps[0].detail}</Text> : null}
        <Text style={[type.body, { color: palette.gold, marginTop: space.sm }]}>{open === 'upgrade' ? 'Hide upgrade plan' : 'View upgrade plan'} ›</Text>
      </BriefCard>
      {open === 'upgrade' ? <FadeView><NextSteps /></FadeView> : null}
      </View>
      <View style={desktop ? { flex: 2, minWidth: 0 } : undefined}>
      {desktop ? <><SectionHeader title="Daily checklist" subtitle={`${tasksDone}/${tasks.length} done · resets 00:00 UTC`} /><DailyChecklist now={now} /></> : null}

      <SectionHeader title="Quick tools" subtitle={favsSet ? (favs.length ? undefined : "No tools starred. Star tools on the Tools tab to add them here") : "Star tools on the Tools tab to choose your own"} />
      <View style={st.grid}>
        {quickTools.map((t) => (
          <Pressable key={t.label} onPress={() => { haptic(); router.push(t.href); }} style={({ pressed }) => [st.tool, pressed && { opacity: 0.75 }]} accessibilityRole="button">
            <t.icon size={22} color={palette.gold} />
            <Text style={[type.body, { marginTop: 6 }]} numberOfLines={1}>{t.short}</Text>
          </Pressable>
        ))}
      </View>

      {recent.length ? (
        <Card style={{ marginTop: space.sm, paddingVertical: space.xs }}>
          <Text style={[type.caption, { paddingTop: space.sm }]}>Continue where you left off</Text>
          {recent.map(({ t, at }) => (
            <Pressable key={t.label} onPress={() => { haptic(); router.push(t.href); }} accessibilityRole="button" style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm }, pressed && { opacity: 0.7 }]}>
              <t.icon size={16} color={palette.cyan} />
              <View style={{ flex: 1 }}>
                <Text style={type.body}>{t.label}</Text>
                <Text style={type.caption}>{ago(at, now.getTime())}</Text>
              </View>
              <ChevronRight size={16} color={palette.textMuted} />
            </Pressable>
          ))}
        </Card>
      ) : null}
      </View>
      </View>
      <CollapsibleSection title="Realm info & reset timers" initiallyOpen={false}>
        <Dashboard now={now} />
        <Card>
          <Text style={type.caption}>Current realm cycle</Text>
          <View style={{ marginTop: space.sm }}><CycleWeekPicker now={now} /></View>
          <View style={{ marginTop: space.md, gap: space.sm }}>
            {themes.map((t) => (
              <Pressable key={t.label} onPress={() => router.push(`/event/${t.eventId}`)} style={st.theme}>
                <Text style={type.caption}>{t.label}</Text>
                <Text style={type.heading}>{t.theme}</Text>
              </Pressable>
            ))}
            {rar ? (
              <View style={[st.theme, { borderColor: palette.goldLine }]}>
                <Text style={[type.caption, { color: palette.gold }]}>Royal Arms Race · Slot {rar.slot} · {rar.utc} UTC</Text>
                <Text style={type.body}>One of: {rar.themes.join(' · ')}</Text>
              </View>
            ) : null}
          </View>
        </Card>
      </CollapsibleSection>
    </Screen>
  );
}

/** A tappable briefing card; tapping opens its detail below it. */
function BriefCard({ icon: Icon, iconColor, title, right, open, onPress, children }: { icon: LucideIcon; iconColor: string; title: string; right?: ReactNode; open: boolean; onPress: () => void; children: ReactNode }) {
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ expanded: open }} style={({ pressed }) => [st.brief, pressed && { opacity: 0.85 }]}>
      <Row style={{ alignItems: 'center', marginBottom: space.sm }}>
        <Icon size={22} color={iconColor} />
        <Text style={[type.heading, { flex: 1, fontSize: 19 }]}>{title}</Text>
        {right}
        <Chevron size={18} color={palette.textSecondary} />
      </Row>
      {children}
    </Pressable>
  );
}

function Pill({ label, color }: { label: string; color: string }) {
  return <View style={{ backgroundColor: tint(color, 0.16), borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: 6 }}><Text style={[type.body, { color }]}>{label}</Text></View>;
}

function DailyChecklist({ now }: { now: Date }) {
  const castles = useAppStore((x) => x.castles);
  const checklist = useAppStore((x) => x.checklist);
  const cooldowns = useAppStore((x) => x.cooldowns);
  const toggleCheck = useAppStore((x) => x.toggleCheck);
  const startCooldown = useAppStore((x) => x.startCooldown);
  const addCastle = useAppStore((x) => x.addCastle);
  const removeCastle = useAppStore((x) => x.removeCastle);
  const [castleId, setCastleId] = useState(castles[0]?.id ?? 'main');
  const [newName, setNewName] = useState('');
  const todayKey = now.toISOString().slice(0, 10);
  const done = checklist.dateKey === todayKey ? checklist.done : {};
  // An old or damaged save could have no castles; the main castle is used then.
  const castle = castles.find((c) => c.id === castleId) ?? castles[0] ?? { id: 'main', name: 'Main Castle', kind: 'main' as const };
  const items = checklistTemplate.filter((i) => i.castle === 'all' || castle.kind === 'main');
  const completed = items.filter((i) => done[`${castle.id}:${i.id}`]).length;

  return (
    <>
      <Text style={[type.caption, { marginBottom: space.sm }]}>{`${castle.name} · resets 00:00 UTC`}</Text>
      <View style={{ marginBottom: space.sm }}><ProgressBar ratio={items.length ? completed / items.length : 0} color={completed === items.length ? palette.success : palette.gold} /></View>
      <ChipRow>
        {castles.map((c) => <Chip key={c.id} label={c.name} active={c.id === castle.id} onPress={() => setCastleId(c.id)} color={c.kind === 'main' ? palette.gold : palette.cyan} />)}
      </ChipRow>
      <Card style={{ paddingVertical: space.xs }}>
        {items.map((i, idx) => {
          const key = `${castle.id}:${i.id}`;
          const isDone = !!done[key];
          const started = cooldowns[key];
          const remaining = i.cooldownHours && started ? started + i.cooldownHours * 3600_000 - now.getTime() : 0;
          return (
            <View key={i.id} style={[st.checkRow, idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border }]}>
              <Pressable onPress={() => { haptic(); toggleCheck(castle.id, i.id, todayKey); }} style={st.checkHit} accessibilityRole="checkbox" accessibilityState={{ checked: isDone }}>
                <View style={[st.box, isDone && st.boxOn]}>{isDone ? <Check size={14} color={palette.bg} strokeWidth={3} /> : null}</View>
                <View style={{ flex: 1 }}>
                  <Text style={[type.body, { fontWeight: '600' }, isDone && { color: palette.textMuted, textDecorationLine: 'line-through' }]}>{i.label}</Text>
                  <Text style={type.caption}>{i.detail}</Text>
                </View>
              </Pressable>
              {i.cooldownHours ? (
                remaining > 0 ? (
                  <Row gap={4}><Hourglass size={13} color={palette.gold} /><LiveDuration style={[type.numberSmall, { color: palette.gold }]} until={started! + i.cooldownHours * 3600_000} /></Row>
                ) : (
                  <IconButton icon={Timer} label="Start cooldown" color={palette.cyan} onPress={async () => {
                    startCooldown(castle.id, i.id, Date.now());
                    if (await ensurePermission()) await scheduleCooldown(`${useAppStore.getState().activeProfile}:${key}`, `${i.label} ready · ${castle.name}`, i.cooldownHours! * 3600);
                  }} />
                )
              ) : null}
            </View>
          );
        })}
      </Card>
      <Row style={{ marginTop: space.md }}>
        <Field placeholder="Farm castle name" value={newName} onChangeText={setNewName} />
        <IconButton icon={Plus} label="Add farm castle" color={palette.cyan} onPress={() => { addCastle(newName); setNewName(''); }} />
        {castle.kind === 'farm' ? <IconButton icon={Trash} label="Remove castle" color={palette.danger} onPress={() => { removeCastle(castle.id); setCastleId('main'); }} /> : null}
      </Row>
      <Row style={{ marginTop: space.sm }}><Badge label="Tip" color={palette.gold} /><Text style={[type.caption, { flex: 1 }]}>Use one essence for the daily quest and bank the rest for Ace Lord Day 6.</Text></Row>
    </>
  );
}

const st = StyleSheet.create({
  theme: { borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: space.md, backgroundColor: palette.bg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  brief: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: radius.lg, padding: space.lg, marginTop: space.md },
  tool: { width: '23%', alignItems: 'center', flexGrow: 1, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: radius.lg, padding: space.md, gap: 4 },
  toolIconUnused: { width: 34, height: 34, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.md },
  checkHit: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: palette.borderStrong, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: palette.cyan, borderColor: palette.cyan },
});
