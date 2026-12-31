/** Overview: what is happening now, how the event works, key facts, a reward preview and preparation. */
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Calculator, Coins, Gift, ListChecks, ListOrdered, Package, Target } from 'lucide-react-native';
import { heroes } from '@/data/seed';
import { utcToLocalLabel } from '@/lib/time';
import { cycleLabel } from '@/components/domain/EventHeader';
import { AllianceTimeCard } from '@/components/domain/AllianceTimeCard';
import { RealmCards } from '@/components/domain/RealmCards';
import { EventPrepCard } from '@/components/domain/EventPrepCard';
import { HeroPortrait } from '@/components/domain/HeroPortrait';
import { ItemSlot } from '@/components/domain/GameUI';
import { eventPrep } from '@/lib/eventPrep';
import { useAppStore } from '@/store/useAppStore';
import { useDesktop } from '@/lib/layout';
import { Chip, ChipRow, MoreText } from '@/components/ui';
import { palette, space, type } from '@/theme';
import { Heading, Numbered, Panel, ScoreLines, TextAction, useEventCtx } from './parts';
import { RoyalSlotTheme } from './EventScoring';

/** Today's objective for a live staged event, or the next stage; never shown for a stage we can't place. */
export function CurrentObjective({ compact }: { compact?: boolean }) {
  const { caps, current: s, goTab, expected } = useEventCtx();
  if (!s) return null;
  return (
    <Panel accent={palette.success} style={{ marginTop: compact ? 0 : space.md }}>
      <Text style={[type.caption, { color: palette.success, fontWeight: '800', letterSpacing: 0.8 }]}>{s.utc ? 'CURRENT SLOT' : expected ? "TODAY'S EXPECTED OBJECTIVE" : "TODAY'S OBJECTIVE"}</Text>
      <Text style={[type.heading, { marginTop: 2 }]}>{s.label} · {s.theme}</Text>
      {s.themes ? <RoyalSlotTheme stage={s} /> : null}
      {!compact && s.scoring.length ? <View style={{ marginTop: space.sm }}><ScoreLines lines={s.scoring.slice(0, 2)} /></View> : null}
      {expected ? <Text style={[type.caption, { color: palette.warning, marginTop: 4 }]}>Provisional until you confirm your event week.</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
        {caps.tabs.includes('scoring') ? <TextAction label="View scoring" icon={ListOrdered} onPress={() => goTab('scoring')} /> : null}
        {caps.tabs.includes('planner') ? <TextAction label="Calculate points" icon={Calculator} primary onPress={() => goTab('planner')} /> : null}
      </View>
    </Panel>
  );
}

function KeyFacts() {
  const { caps } = useEventCtx();
  const ev = caps.ev;
  const desktop = useDesktop();
  const facts: [string, string][] = [];
  facts.push(['Category', ev.category]);
  facts.push(['Runs', caps.random ? 'At random' : ev.window ? `${ev.window.from} to ${ev.window.until} (UTC)` : cycleLabel(ev.cycleWeek)]);
  if (ev.days?.length && !caps.random) facts.push(['Days', ev.days.length === 7 ? 'Every day' : ev.days.join(', ')]);
  if (ev.days?.length && !caps.random && !caps.allianceTimed && !ev.window) facts.push(['Starts', `${ev.startUtc} UTC · ${utcToLocalLabel(ev.days[0]!, ev.startUtc).split(' ').pop()} your time`]);
  if (caps.allianceTimed) facts.push(['Start time', 'Set by your alliance']);
  if (ev.durationHours && !caps.random && !ev.window) facts.push(['Length', ev.durationHours >= 24 ? `${Math.round((ev.durationHours / 24) * 10) / 10} days` : `${Math.round(ev.durationHours * 10) / 10} hours`]);
  if (ev.rotationWeek) facts.push(['Rotation', `Week ${ev.rotationWeek} of 4`]);
  if (ev.category === 'Alliance') facts.push(['Taking part', 'With your alliance']);
  if (ev.category === 'Cross-Realm War') facts.push(['Taking part', 'Realm against realm']);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderTopColor: palette.border }}>
      {facts.map(([k, v]) => (
        <View key={k} style={{ width: desktop ? '33.33%' : '50%', paddingVertical: 8, paddingRight: space.sm, borderBottomWidth: 1, borderBottomColor: palette.border }}>
          <Text style={[type.caption, { color: palette.textMuted }]}>{k}</Text>
          <Text style={[type.body, { fontWeight: '600' }]}>{v}</Text>
        </View>
      ))}
    </View>
  );
}

export function CurrencyPanel() {
  const { caps } = useEventCtx();
  if (!caps.currencies.length) return null;
  return (
    <>
      <Heading title="Event currencies" icon={Coins} sub="What carries over and what to spend before the event ends." />
      <View style={{ gap: space.sm }}>
        {caps.currencies.map((c) => (
          <View key={c.id} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
            <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, borderWidth: 1, borderColor: c.expires ? palette.danger : palette.success, marginTop: 2 }}>
              <Text style={[type.caption, { fontSize: 10, fontWeight: '800', color: c.expires ? palette.danger : palette.success }]}>{c.expires ? 'EXPIRES' : 'CARRIES OVER'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[type.body, { fontWeight: '700' }]}>{c.name}</Text>
              <Text style={type.bodySecondary}>{c.guidance}</Text>
              {c.salvage ? <Text style={type.caption}>{c.salvage}</Text> : null}
            </View>
          </View>
        ))}
        <Text onPress={() => router.push('/tools/items' as Href)} accessibilityRole="link" style={[type.caption, { color: palette.cyan }]}>Check items, expiry and where they score in the Item Codex ›</Text>
      </View>
    </>
  );
}

export function EventOverview() {
  const { caps, now, run, live, goTab } = useEventCtx();
  const ev = caps.ev;
  const anchor = useAppStore((s) => s.aceLordAnchorWeek);
  const prep = useMemo(() => eventPrep(now, anchor), [now, anchor]);
  const showPrep = prep.eventId === ev.id && !!run && run.status !== 'ended';
  const featured = useMemo(() => heroes.filter((h) => ev.featuredHeroes?.includes(h.id)), [ev.featuredHeroes]);
  const steps = caps.plain.slice(0, 3);
  // Only item-like entries make a preview; sentences stay in the Rewards tab.
  const preview = (ev.rewards ?? []).filter((r) => r.length <= 40 && !/[.:]\s|[.:]$/.test(r)).slice(0, 4);
  return (
    <View>
      <CurrentObjective />
      {caps.allianceTimed ? <View style={{ marginTop: space.md }}><AllianceTimeCard ev={ev} /></View> : null}

      {ev.id === 'alliance-showdown' ? (
        <Panel accent={palette.gold} style={{ marginTop: space.md }}>
          <Text style={type.heading}>Showdown helper</Text>
          <Text style={[type.bodySecondary, { marginVertical: space.sm }]}>Pick the quest you took and see how much you need to finish it.</Text>
          <View style={{ flexDirection: 'row' }}><TextAction label="Open the helper" icon={ListChecks} primary onPress={() => router.push('/tools/showdown' as Href)} /></View>
        </Panel>
      ) : null}

      <Heading title="About this event" />
      <MoreText text={ev.summary} style={type.body} />
      {ev.cadence && ev.cadence !== ev.summary ? <Text style={[type.caption, { marginTop: 4 }]}>{ev.cadence}</Text> : null}
      <View style={{ marginTop: space.md }}><KeyFacts /></View>
      {ev.id === 'royal-arms-race' ? <Text style={[type.caption, { marginTop: 4 }]}>Reminders: one a day, before the first slot (00:00 UTC). The 08:00 and 16:00 slots don't get their own reminder.</Text> : null}

      {steps.length ? (
        <>
          <Heading title="How it works" sub={caps.plain.length > steps.length && caps.tabs.includes('strategy') ? 'The first rules; every rule is under Strategy.' : undefined} />
          <Numbered items={steps} />
        </>
      ) : null}

      {preview.length ? (
        <>
          <Heading title="Featured rewards" icon={Gift} right={caps.tabs.includes('rewards') ? <Text onPress={() => goTab('rewards')} accessibilityRole="button" style={[type.caption, { color: palette.cyan, fontWeight: '700' }]}>View all rewards</Text> : undefined} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{preview.map((r, i) => <ItemSlot key={`${i}-${r}`} label={r} />)}</View>
        </>
      ) : null}

      {showPrep ? (
        <>
          <Heading title="Use today, save for later" icon={Package} sub={`${prep.event}: from the items you've recorded`} />
          <EventPrepCard now={now} inline />
        </>
      ) : null}

      {ev.id === 'ace-lord' || ev.id === 'arms-race' ? (
        <>
          <Heading title="Hero choice card" icon={Target} />
          <RealmCards kind={ev.id} />
        </>
      ) : null}

      {featured.length ? (
        <>
          <Heading title="Featured heroes" />
          <ChipRow>{featured.map((h) => <Chip key={h.id} label={h.name} leading={<HeroPortrait hero={h} size={22} />} onPress={() => router.push(`/hero/${h.id}`)} />)}</ChipRow>
        </>
      ) : null}

      {!live && !caps.stages.length && run == null && !caps.random && !ev.days?.length ? (
        <Text style={[type.caption, { marginTop: space.md }]}>No schedule is recorded for this event yet.</Text>
      ) : null}
    </View>
  );
}
