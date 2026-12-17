/** Scoring: how points are earned, for the selected stage and for the whole event, with search on long lists. */
import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Calculator, Search } from 'lucide-react-native';
import type { EventStage } from '@/lib/eventCapabilities';
import { useAppStore } from '@/store/useAppStore';
import { palette, radius, space, type } from '@/theme';
import { Heading, ScoreLines, StageContext, TextAction, useEventCtx } from './parts';

/** Royal Arms Race: each slot draws one theme at random. The player can mark the one they see; nothing is predicted. */
export function RoyalSlotTheme({ stage }: { stage: EventStage }) {
  const { caps, now, current } = useEventCtx();
  const key = `${caps.ev.id}:${now.toISOString().slice(0, 10)}:${stage.key}`;
  const seen = useAppStore((s) => s.eventThemes?.[key]);
  const setTheme = useAppStore((s) => s.setEventTheme);
  const isNow = current?.key === stage.key;
  return (
    <View style={{ marginTop: space.sm }}>
      <Text style={[type.caption, { color: palette.textSecondary }]}>
        {seen ? `You marked today's theme: ${seen}` : `One of these ${stage.themes!.length} themes is drawn at random${isNow ? '. Tap the one you see in-game.' : '.'}`}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
        {stage.themes!.map((t) => {
          const on = seen === t;
          return (
            <Pressable key={t} disabled={!isNow} onPress={() => setTheme(key, on ? null : t)} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !isNow }}
              style={{ minHeight: 32, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: on ? palette.gold : palette.border, backgroundColor: on ? palette.goldDim : 'transparent' }}>
              <Text style={[type.caption, { color: on ? palette.gold : palette.text }]}>{t}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const CATS: [string, RegExp][] = [
  ['Construction and research', /construct|build|research|power/i],
  ['Troop training', /train|troop/i],
  ['Speedups', /speed ?up/i],
  ['Heroes', /hero|shard|scroll|bond|recruit/i],
  ['Gear, runes and stones', /gear|rune|holystone|essence|totem|draconic|stone|curio/i],
  ['Gathering and stamina', /gather|stamina|\bap\b|food|wood|iron/i],
  ['Battle', /kill|defeat|attack|battle|march|rally|stronghold|control/i],
  ['Diamonds', /diamond/i],
];

/** Groups long point lists by what the line is about; short lists stay as they are. */
function grouped(lines: string[]): [string, string[]][] {
  if (lines.length <= 6) return [['', lines]];
  const out = new Map<string, string[]>();
  for (const l of lines) {
    const head = l.includes(':') ? l.split(':')[0]! : l;
    const cat = CATS.find(([, re]) => re.test(head))?.[0] ?? 'Other';
    out.set(cat, [...(out.get(cat) ?? []), l]);
  }
  return [...out.entries()].sort((a, b) => (a[0] === 'Other' ? 1 : b[0] === 'Other' ? -1 : 0));
}

export function EventScoring() {
  const { caps, selected, goTab } = useEventCtx();
  const [q, setQ] = useState('');
  const stageLines = selected?.scoring ?? [];
  const groups = useMemo(() => grouped(caps.earn), [caps.earn]);
  const total = stageLines.length + caps.earn.length;
  const plannerFor = caps.calculator === 'AL' || caps.calculator === 'AR';
  return (
    <View>
      {total > 8 ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.md, paddingHorizontal: space.sm, minHeight: 44, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface }}>
          <Search size={16} color={palette.textMuted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search actions and items" placeholderTextColor={palette.textMuted} accessibilityLabel="Search scoring"
            style={[type.body, { flex: 1, paddingVertical: 8, color: palette.text, outlineStyle: 'none' } as object]} />
          {q ? <Text onPress={() => setQ('')} accessibilityRole="button" style={[type.caption, { color: palette.cyan }]}>Clear</Text> : null}
        </View>
      ) : null}

      {selected && (stageLines.length || selected.themes) ? (
        <>
          <Heading title={`${selected.label} · ${selected.short}`} sub={selected.utc ? `${selected.utc} UTC` : selected.weekday ? `${selected.weekday} (UTC day)` : undefined} />
          <StageContext />
          {selected.themes ? <RoyalSlotTheme stage={selected} /> : null}
          {stageLines.length ? <ScoreLines lines={stageLines} query={q} /> : null}
          {stageLines.some((l) => /\(in-game\)/.test(l)) ? <Text style={[type.caption, { marginTop: 4 }]}>Lines marked in-game were checked on the game screen; the rest are from community sources.</Text> : null}
          {plannerFor && caps.tabs.includes('planner') ? (
            <View style={{ flexDirection: 'row', marginTop: space.sm }}>
              <TextAction label={`Calculate ${selected.label} points`} icon={Calculator} primary onPress={() => goTab('planner')} />
            </View>
          ) : null}
        </>
      ) : null}

      {caps.earn.length ? (
        <>
          <Heading title={caps.stages.length ? 'Event-wide scoring' : 'How to earn points'} sub="Points as the game lists them. Each value is for the unit shown on its line." />
          {groups.map(([cat, lines]) => (
            <View key={cat || 'all'} style={{ marginBottom: space.sm }}>
              {cat ? <Text style={[type.caption, { color: palette.textSecondary, fontWeight: '700', letterSpacing: 0.6, marginBottom: 4 }]}>{cat.toUpperCase()}</Text> : null}
              <ScoreLines lines={lines} query={q} />
            </View>
          ))}
        </>
      ) : null}
      {caps.calculator && !plannerFor ? (
        <View style={{ flexDirection: 'row', marginTop: space.sm }}>
          <TextAction label="Open the calculator" icon={Calculator} primary onPress={() => goTab('planner')} />
        </View>
      ) : null}
    </View>
  );
}
