import { useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Badge, Card, Field, ProgressBar } from '@/components/ui';
import { palette, radius, space, type } from '@/theme';
import { MAX_PER_BUILDING, absentKey, buildingName, findInPlan, fmtTroops, loadOf, marchIn, shiftTimes, troopIn, type Building, type Live, type Plan, type Settings } from '@/lib/conquest';

/** Both shifts of a plan. Read-only unless `onPick` is given (then tapping a person picks them). */
export function PlanBoard({ plan, settings, live, you, onPick, showLoad, find = true, only }: {
  plan: Plan; settings: Settings; live?: Live | null; you?: string; onPick?: (shift: 0 | 1, id: string) => void; showLoad?: boolean; find?: boolean; only?: 0 | 1;
}) {
  const { width } = useWindowDimensions();
  const wide = width >= 900 && only === undefined;
  const [q, setQ] = useState('');
  const hits = findInPlan(plan, q);
  const hit = (id: string | null) => !!id && ((you && id === you) || (!!q.trim() && plan.people[id]?.name.toLowerCase().startsWith(q.trim().toLowerCase())));
  const name = (id: string) => plan.people[id]?.name ?? 'Removed';

  // A plain function, not a component, so rows are not rebuilt from scratch on every change.
  const person = (id: string, shift: 0 | 1, right?: string, b?: Building) => {
    const p = plan.people[id];
    const less = b?.send?.[id];
    const full = b ? marchIn(b, id, plan.people) : p?.march ?? 0;
    const second = !!b?.alt?.includes(id);
    // A troop type that does not match the building (after a captain of another type was put in by hand).
    const wrong = !!b?.troop && !!p && troopIn(b, id, plan.people) !== b.troop;
    const body = (
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm, paddingVertical: 3, paddingHorizontal: 4, borderRadius: radius.sm, backgroundColor: hit(id) ? palette.cyanDim : 'transparent' }}>
        <Text style={[type.body, { flexShrink: 1 }]} numberOfLines={1}>{`${name(id)}${p ? (less !== undefined ? ` · send ${fmtTroops(less)} of ${fmtTroops(full)}` : ` · ${fmtTroops(full)}`) : ''}`}</Text>
        <Text style={[type.caption, wrong ? { color: palette.danger } : second ? { color: palette.gold } : null]}>{right ?? (p ? `T${p.tier} ${b ? troopIn(b, id, plan.people) : p.troop}${wrong ? ` · not ${b?.troop}` : second ? ' · 2nd type' : p.alt && !b ? ` · also ${p.alt}` : ''}` : '')}</Text>
      </View>
    );
    return onPick ? <Pressable onPress={() => onPick(shift, id)} accessibilityRole="button" accessibilityLabel={`Move ${name(id)}`} style={{ minHeight: 36, justifyContent: 'center' }}>{body}</Pressable> : body;
  };

  const shiftView = (i: 0 | 1) => {
    const sp = plan.shifts[i];
    return (
      <View key={i} style={{ flex: 1, gap: space.md, minWidth: 0 }}>
        <Text style={type.heading}>{`Shift ${i + 1}  `}<Text style={type.bodySecondary}>{shiftTimes(settings, i)}</Text></Text>
        {sp.buildings.map((b) => {
          const cap = b.captain ? plan.people[b.captain] : undefined;
          const absent = live?.absent.includes(absentKey(i, b.id));
          const load = loadOf(b, plan.people, settings.capCounts);
          if (!onPick && !b.captain && !b.members.length) return null;
          return (
            <Card key={b.id} accent={b.id === 'hall' ? palette.gold : absent ? palette.danger : undefined} style={{ gap: space.sm, borderColor: hit(b.captain) || b.members.some(hit) ? palette.cyan : undefined }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm }}>
                <Text style={[type.body, { fontWeight: '700' }]}>{buildingName(b.id)}</Text>
                <Text style={[type.caption, { textTransform: 'uppercase', letterSpacing: 0.6 }]}>{b.troop ?? ''}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
                <Badge label="CAPTAIN" color={palette.gold} />
                {b.captain ? (
                  onPick ? <Pressable onPress={() => onPick(i, b.captain!)} accessibilityRole="button" accessibilityLabel={`Move ${name(b.captain)}`} style={{ minHeight: 36, justifyContent: 'center' }}><Text style={[type.body, { fontWeight: '700', color: hit(b.captain) ? palette.cyan : palette.text }]}>{`${name(b.captain)}${cap ? ` · T${cap.tier} · rally ${fmtTroops(cap.rally)}` : ''}`}</Text></Pressable>
                    : <Text style={[type.body, { fontWeight: '700', color: hit(b.captain) ? palette.cyan : palette.text }]}>{name(b.captain)}</Text>
                ) : <Text style={type.bodySecondary}>{'Needs a captain'}</Text>}
                {absent ? <Badge label="NOT HERE" color={palette.danger} /> : null}
              </View>
              {showLoad && b.captain ? (
                <View style={{ gap: 4 }}>
                  <ProgressBar ratio={load.cap ? Math.min(1, load.used / load.cap) : 0} color={b.id === 'hall' ? palette.gold : palette.cyan} />
                  {b.members.length + 1 > MAX_PER_BUILDING ? <Text style={[type.caption, { color: palette.danger }]}>{`${b.members.length + 1} people: a building holds ${MAX_PER_BUILDING}.`}</Text> : null}
                  <Text style={type.caption}>{`${fmtTroops(load.used)} of ${fmtTroops(load.cap)} filled${settings.capCounts ? ', captain included' : ''} · ${load.used > load.cap ? `${fmtTroops(load.used - load.cap)} over` : `${fmtTroops(load.cap - load.used)} spare`}`}</Text>
                </View>
              ) : null}
              {b.members.length ? <View>{b.members.map((m) => <View key={m}>{person(m, i, undefined, b)}</View>)}</View>
                : <Text style={type.caption}>{b.captain ? 'Captain holds alone' : ''}</Text>}
            </Card>
          );
        })}
        <Card style={{ gap: space.xs }}>
          <Text style={[type.body, { fontWeight: '700' }]}>Reserves</Text>
          {sp.reserves.length ? sp.reserves.map((m) => <View key={m}>{person(m, i)}</View>) : <Text style={type.caption}>Everyone on this shift has a place.</Text>}
        </Card>
      </View>
    );
  };

  return (
    <View style={{ gap: space.md }}>
      {find ? (
        <Card style={{ gap: space.sm }}>
          <Field label="Find yourself" value={q} onChangeText={setQ} placeholder="Type your in-game name" autoCapitalize="none" />
          <Text accessibilityLiveRegion="polite" style={[type.body, { color: palette.gold, fontWeight: '600' }]}>
            {!q.trim() ? 'Type your name to see your building and shift.' : hits.length ? hits.join(' · ') : 'Not on the plan. Check the reserves, or ask your organiser.'}
          </Text>
        </Card>
      ) : null}
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: space.lg }}>
        {only !== undefined ? shiftView(only) : [shiftView(0), shiftView(1)]}
      </View>
    </View>
  );
}
