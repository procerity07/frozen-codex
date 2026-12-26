/** The editing pieces of Personal Strategy, shared by the setup and the My plan / Settings sections. */
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, Switch, Text, View } from 'react-native';
import { Check, Lock, LockOpen, Search } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import { Button, Card, Chip, ChipRow, Field, NumberField, ProgressBar, Row, Segmented, Stepper } from '@/components/ui';
import { palette, space, tint, type } from '@/theme';
import { useAppStore } from '@/store/useAppStore';
import { useEvents } from '@/store/useLiveData';
import { useNow } from '@/store/useNow';
import { checklistTemplate } from '@/data/seed';
import type { BagDayKey, TroopFocus } from '@/types/game';
import { CATEGORY_LABEL, CATEGORIES, formatQty, type CategoryId } from '@/lib/strategy/catalog';
import { overrideEnd, participation, ROYAL_ID, ruleFor, VERDICT_LABEL, type ItemVerdict } from '@/lib/strategy/engine';
import { readiness, coverText } from '@/lib/strategy/readiness';
import { rulesFor, toggleRule } from '@/lib/strategy/automation';
import { TASK_MINUTES } from '@/lib/strategy/briefing';
import { styleLabel, categorySummary, dayState, itemRulesIn, MORE_STYLES, overallState, PLAY_STYLES, protectMeaning, protectRule, READY_LABEL, type ReadyState } from '@/lib/strategy/summary';
import {
  DETAIL_HELP, DETAIL_LABEL, isHHMM, MODE_LABEL, normaliseStrategy, NOTIFY_LABEL, PARTICIPATION_LABEL, PARTICIPATIONS, PRIORITY_LABEL, RULE_LABEL, TROOP_PICKS,
  type BriefingDetail, type ItemRule, type ItemRuleKind, type Mode, type NotifyKey, type Override, type Participation, type Preset, type ProgressPriority, type StrategySettings, type TroopPick,
} from '@/lib/strategy/types';
import { useStrategyView } from './useStrategy';

export const VERDICT_COLOR: Record<ItemVerdict['verdict'], string> = { use: palette.success, save: palette.gold, protected: palette.cyan, reserve: palette.cyan, check: palette.textSecondary, idle: palette.textMuted };
export const READY_COLOR: Record<ReadyState, string> = { ready: palette.success, partial: palette.gold, more: palette.gold, unknown: palette.textSecondary };

export function useStrategy(): [StrategySettings, (p: Partial<StrategySettings>) => void] {
  const s = useAppStore((x) => x.strategy);
  const set = useAppStore((x) => x.setStrategy);
  return [useMemo(() => normaliseStrategy(s), [s]), set];
}

/** Asks before replacing something the player set up themselves. */
export function confirmAsk(title: string, body: string, ok: () => void, cancel?: () => void, labels: [string, string] = ['Cancel', 'Replace']) {
  if (Platform.OS === 'web') { if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${body}`)) ok(); else cancel?.(); return; }
  Alert.alert(title, body, [{ text: labels[0], style: 'cancel', onPress: cancel }, { text: labels[1], style: 'destructive', onPress: ok }]);
}

/** A tappable choice with a tick box, a title and a short explanation. */
export function CheckRow({ label, help, checked, onPress, radio }: { label: string; help?: string; checked: boolean; onPress: () => void; radio?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole={radio ? 'radio' : 'checkbox'} accessibilityState={radio ? { selected: checked } : { checked }} accessibilityLabel={help ? `${label}. ${help}` : label}
      style={({ pressed }) => ({ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start', paddingVertical: space.sm, borderTopWidth: 1, borderTopColor: palette.border, opacity: pressed ? 0.8 : 1 })}>
      <View style={{ width: 22, height: 22, marginTop: 1, borderRadius: radio ? 11 : 6, borderWidth: 1.5, borderColor: checked ? palette.gold : palette.borderStrong, backgroundColor: checked ? tint(palette.gold, 0.18) : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {checked ? <Check size={14} color={palette.gold} /> : null}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[type.body, { fontWeight: checked ? '700' : '500' }]}>{label}</Text>
        {help ? <Text style={type.caption}>{help}</Text> : null}
      </View>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ play style & events */

export function PlayStyleEditor({ onPick, picked = true }: { onPick?: (p: Preset) => void; picked?: boolean }) {
  const [s, set] = useStrategy();
  const extra = MORE_STYLES.some((x) => x.preset === s.preset);
  const [more, setMore] = useState(extra);
  const choose = (p: Preset) => { set({ preset: p }); onPick?.(p); };
  return (
    <View>
      {PLAY_STYLES.map((x) => <CheckRow key={x.preset} radio label={x.label} help={x.help} checked={picked && s.preset === x.preset} onPress={() => choose(x.preset)} />)}
      {more ? MORE_STYLES.map((x) => <CheckRow key={x.preset} radio label={x.label} help={x.help} checked={picked && s.preset === x.preset} onPress={() => choose(x.preset)} />) : (
        <Pressable onPress={() => setMore(true)} accessibilityRole="button" style={{ paddingVertical: space.sm, borderTopWidth: 1, borderTopColor: palette.border }}>
          <Text style={[type.caption, { color: palette.cyan }]}>More options</Text>
        </Pressable>
      )}
      <Row style={{ justifyContent: 'space-between', marginTop: space.sm }}>
        <Text style={[type.body, { flex: 1 }]}>Still suggest free rewards in events I don't spend in</Text>
        <Switch value={s.freeRewards} onValueChange={(v) => set({ freeRewards: v })} accessibilityLabel="Suggest free rewards" />
      </Row>
    </View>
  );
}

export function EventEditor({ coreOnly }: { coreOnly?: boolean }) {
  const [s, set] = useStrategy();
  const events = useEvents();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const core = ['ace-lord', 'arms-race', ROYAL_ID];
  const list = useMemo(() => {
    const byId = new Map(events.map((e) => [e.id, e]));
    const first = core.map((id) => byId.get(id)).filter(Boolean) as typeof events;
    if (coreOnly) return first;
    const rest = events.filter((e) => !core.includes(e.id) && (!q || e.name.toLowerCase().includes(q.toLowerCase())));
    const own = rest.filter((e) => s.events[e.id]);
    return q ? [...first.filter((e) => e.name.toLowerCase().includes(q.toLowerCase())), ...rest] : [...first, ...own];
  }, [events, q, coreOnly, s.events]);
  const setP = (id: string, p: Participation) => { const next = { ...s.events }; if (p === 'global') delete next[id]; else next[id] = p; set({ events: next }); };
  return (
    <View>
      {!coreOnly ? <Row style={{ marginBottom: space.sm }}><Search size={16} color={palette.textMuted} /><Field placeholder="Find another event" value={q} onChangeText={setQ} accessibilityLabel="Find another event" /></Row> : null}
      {list.map((e) => {
        const own = s.events[e.id] ?? 'global';
        const eff = participation(s, e.id);
        return (
          <Card key={e.id} style={{ padding: space.sm }}>
            <Pressable onPress={() => setOpen(open === e.id ? null : e.id)} accessibilityRole="button" accessibilityState={{ expanded: open === e.id }} accessibilityLabel={`${e.name}: ${PARTICIPATION_LABEL[eff]}`}>
              <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }} gap={4}>
                <Text style={[type.body, { flexShrink: 1, fontWeight: '600' }]}>{e.name}</Text>
                <Text style={[type.caption, { color: own === 'global' ? palette.textSecondary : palette.cyan }]}>{own === 'global' ? `${PARTICIPATION_LABEL[eff]} (from your strategy)` : PARTICIPATION_LABEL[own]}</Text>
              </Row>
            </Pressable>
            {open === e.id ? <ChipRow>{PARTICIPATIONS.map((p) => <Chip key={p} label={PARTICIPATION_LABEL[p]} active={own === p} onPress={() => setP(e.id, p)} />)}</ChipRow> : null}
          </Card>
        );
      })}
      {!coreOnly && !q ? <Text style={type.caption}>Hidden events stay in the calendar. Search to set any other event.</Text> : null}
    </View>
  );
}

export function TroopEditor() {
  const [s, set] = useStrategy();
  const focus = useAppStore((x) => x.troopFocus);
  const setFocus = useAppStore((x) => x.setTroopFocus);
  const main: TroopPick | null = focus === 'All' ? null : focus;
  const pickMain = (t: TroopFocus, style: 'single' | 'mixed' | 'none') => {
    setFocus(t);
    const order = t === 'All' ? s.troop.order : [t as TroopPick, ...s.troop.order.filter((x) => x !== t)];
    set({ troop: { ...s.troop, style, second: s.troop.second === t ? null : s.troop.second, order } });
  };
  return (
    <View>
      <Text style={type.caption}>Main troop type (the same as your profile's troop type at the top of the app)</Text>
      <ChipRow>
        {TROOP_PICKS.map((t) => <Chip key={t} label={t} active={main === t} onPress={() => pickMain(t, 'single')} />)}
        <Chip label="Mixed" active={focus === 'All' && s.troop.style === 'mixed'} onPress={() => pickMain('All', 'mixed')} />
        <Chip label="No preference" active={focus === 'All' && s.troop.style !== 'mixed'} onPress={() => pickMain('All', 'none')} />
      </ChipRow>
      <Text style={[type.caption, { marginTop: space.sm }]}>Second troop type</Text>
      <ChipRow>
        <Chip label="None" active={!s.troop.second} onPress={() => set({ troop: { ...s.troop, second: null } })} />
        {TROOP_PICKS.filter((t) => t !== main).map((t) => <Chip key={t} label={t} active={s.troop.second === t} onPress={() => set({ troop: { ...s.troop, second: t, order: [...(main ? [main] : []), t, ...TROOP_PICKS.filter((x) => x !== main && x !== t)] } })} />)}
      </ChipRow>
      {s.troop.order.length ? <Text style={[type.caption, { marginTop: space.xs }]}>Order: {s.troop.order.join(' → ')}</Text> : null}
    </View>
  );
}

const PRIORITIES: ProgressPriority[] = ['heroes', 'buildings', 'research', 'equipment', 'troops', 'dragon'];
export function PriorityEditor() {
  const [s, set] = useStrategy();
  const toggle = (p: ProgressPriority) => set({ priorities: s.priorities.includes(p) ? s.priorities.filter((x) => x !== p) : [...s.priorities, p] });
  return (
    <View>
      <Text style={type.caption}>Tap in the order you care about them. Tap again to remove.</Text>
      <ChipRow>{PRIORITIES.map((p) => { const i = s.priorities.indexOf(p); return <Chip key={p} label={i >= 0 ? `${i + 1}. ${PRIORITY_LABEL[p]}` : PRIORITY_LABEL[p]} active={i >= 0} onPress={() => toggle(p)} />; })}</ChipRow>
    </View>
  );
}

/* ------------------------------------------------------------------ resources */

export const RULE_HELP = 'Protect: kept for your plan. Always keep: never suggested below that amount. Never recommend spending: never suggested at all, even in your events.';
const SIMPLE_RULES: ItemRuleKind[] = ['global', 'protected', 'never'];
const MORE_RULES: ItemRuleKind[] = ['always', 'ace-lord', 'arms-race', 'event', 'day', 'overlap'];

/** Category rule control: Follow / Protect / Never, asking first if it would override item rules in it. */
function CategoryControls({ c }: { c: CategoryId }) {
  const [s, set] = useStrategy();
  const cur = s.categoryRules[c]?.kind ?? 'global';
  const apply = (kind: ItemRuleKind) => {
    const rule: ItemRule | null = kind === 'global' ? null : kind === 'protected' ? protectRule(s.preset) : { kind };
    const doIt = (clearItems: boolean) => {
      const rules = { ...s.categoryRules }; if (rule) rules[c] = rule; else delete rules[c];
      const itemRules = { ...s.itemRules }; if (clearItems) for (const it of itemRulesIn(s, c)) delete itemRules[it.id];
      set({ categoryRules: rules, itemRules });
    };
    const own = itemRulesIn(s, c);
    if (own.length && kind !== 'global') {
      confirmAsk('Replace item rules?', `${own.map((i) => i.name).join(', ')} ${own.length === 1 ? 'has its own rule' : 'have their own rules'}, which come first. Replace ${own.length === 1 ? 'it' : 'them'} with this category rule too? If not, the category rule applies to the rest only.`, () => doIt(true), () => doIt(false), ['Keep item rules', 'Replace']);
      return;
    }
    doIt(false);
  };
  const isProt = cur !== 'global' && cur !== 'never' && !['always'].includes(cur);
  return (
    <View style={{ marginBottom: space.xs }}>
      <ChipRow>
        <Chip label="Follow strategy" active={cur === 'global'} onPress={() => apply('global')} />
        <Chip label="Protect all" active={isProt} onPress={() => apply('protected')} />
        <Chip label="Never spend" active={cur === 'never'} onPress={() => apply('never')} />
      </ChipRow>
      {isProt ? <Text style={type.caption}>{protectMeaning(s.preset)}</Text> : null}
    </View>
  );
}

export function ResourcesEditor({ focusItem }: { focusItem?: string }) {
  const view = useStrategyView();
  const [s] = useStrategy();
  const [q, setQ] = useState('');
  const focusCat = focusItem ? view.items.find((v) => v.item.id === focusItem)?.item.category : undefined;
  const [openCat, setOpenCat] = useState<CategoryId | null>(focusCat ?? null);
  const [openItem, setOpenItem] = useState<string | null>(focusItem ?? null);
  const found = q ? view.items.filter((v) => v.item.name.toLowerCase().includes(q.toLowerCase())) : [];
  return (
    <View>
      <Text style={type.caption}>{RULE_HELP} Amounts are what you type in: Frozen Codex can't read your game inventory.</Text>
      <Row style={{ marginVertical: space.sm }}><Search size={16} color={palette.textMuted} /><Field placeholder="Find an item" value={q} onChangeText={setQ} accessibilityLabel="Find an item" /></Row>
      {q ? found.map((v) => <ItemRow key={v.item.id} v={v} open={openItem === v.item.id} onToggle={() => setOpenItem(openItem === v.item.id ? null : v.item.id)} />) : CATEGORIES.map((c) => {
        const list = view.items.filter((v) => v.item.category === c);
        if (!list.length) return null;
        const open = openCat === c;
        return (
          <Card key={c} style={{ padding: space.sm }}>
            <Pressable onPress={() => setOpenCat(open ? null : c)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${CATEGORY_LABEL[c]}: ${categorySummary(s, c)}`}>
              <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }} gap={4}>
                <Text style={[type.body, { fontWeight: '600', flexShrink: 1 }]}>{CATEGORY_LABEL[c]}</Text>
                <Text style={type.caption}>{categorySummary(s, c)}</Text>
              </Row>
            </Pressable>
            {open ? (
              <View style={{ marginTop: space.sm }}>
                {c !== 'event-items' ? <CategoryControls c={c} /> : <Text style={type.caption}>These are lost when their event ends, so they are suggested before then unless you protect them.</Text>}
                {list.map((v) => <ItemRow key={v.item.id} v={v} open={openItem === v.item.id} onToggle={() => setOpenItem(openItem === v.item.id ? null : v.item.id)} />)}
              </View>
            ) : null}
          </Card>
        );
      })}
    </View>
  );
}

export function ItemRow({ v, open, onToggle }: { v: ItemVerdict; open: boolean; onToggle: () => void }) {
  const [s, set] = useStrategy();
  const events = useEvents();
  const setQty = useAppStore((x) => x.setBagQty);
  const { rule, level } = ruleFor(s, v.item);
  const own = s.itemRules[v.item.id];
  const [more, setMore] = useState(!!own && MORE_RULES.includes(own.kind));
  const locked = v.verdict === 'protected' || v.verdict === 'save' || v.verdict === 'reserve';
  const Icon = locked ? Lock : LockOpen;
  const r = s.reserves[v.item.id];
  const units = v.item.reserveUnits;
  const setRule = (k: ItemRuleKind, extra: Partial<ItemRule> = {}) => { const next = { ...s.itemRules }; if (k === 'global') delete next[v.item.id]; else next[v.item.id] = { kind: k, ...extra }; set({ itemRules: next }); };
  const clearQty = () => { const inv = { ...useAppStore.getState().bagInventory }; delete inv[v.item.id]; useAppStore.setState({ bagInventory: inv }); };
  const days = Object.keys(v.item.points) as BagDayKey[];
  const num = (n: number | null) => (n === null ? 'not entered' : formatQty(v.item, n));
  return (
    <View style={{ paddingVertical: space.sm, borderTopWidth: 1, borderTopColor: palette.border }}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${v.item.name}: ${VERDICT_LABEL[v.verdict]}. ${v.reason}`}>
        <Row style={{ alignItems: 'flex-start' }}>
          <Icon size={16} color={VERDICT_COLOR[v.verdict]} style={{ marginTop: 2 }} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }} gap={4}>
              <Text style={[type.body, { fontWeight: '600', flexShrink: 1 }]}>{v.item.name}</Text>
              <Text style={[type.caption, { color: VERDICT_COLOR[v.verdict], fontWeight: '700' }]}>{VERDICT_LABEL[v.verdict]}</Text>
            </Row>
            <Text style={type.caption} numberOfLines={open ? undefined : 2}>{v.reason}</Text>
          </View>
        </Row>
      </Pressable>
      {open ? (
        <View style={{ marginTop: space.sm, gap: space.xs, paddingLeft: 24 }}>
          {v.item.note ? <Text style={[type.caption, { color: palette.textSecondary }]}>{v.item.note}</Text> : null}
          <Text style={type.caption}>You have {num(v.owned)} · always keep {v.reserve ? formatQty(v.item, v.reserve) : 'nothing set'}{v.available !== null ? ` · can spare ${formatQty(v.item, v.available)}` : ''}</Text>
          {v.verdict === 'use' && v.recommend !== null ? <Text style={[type.caption, { color: palette.success }]}>Use {formatQty(v.item, v.recommend)} today, leaving {num(v.remaining)}</Text> : null}
          <Row style={{ flexWrap: 'wrap' }}>
            {v.owned === null ? <Button compact variant="secondary" label="Enter how many I have" onPress={() => setQty(v.item.id, 0)} /> : (
              <>
                <NumberField label={`How many I have (${v.item.unit === 'minute' ? 'minutes' : `${v.item.unit}s`})`} value={v.owned} onChange={(n) => setQty(v.item.id, n)} width={170} />
                <Button compact variant="ghost" label="I don't know" onPress={clearQty} />
              </>
            )}
          </Row>
          <Text style={type.caption}>Always keep this amount</Text>
          <Row style={{ flexWrap: 'wrap' }}>
            <NumberField name="Always keep" value={r?.qty ?? 0} onChange={(n) => { const next = { ...s.reserves }; if (n > 0) next[v.item.id] = { qty: n, unit: r?.unit ?? units[0]! }; else delete next[v.item.id]; set({ reserves: next }); }} width={110} decimal={units[0] !== 'count'} />
            {units.length > 1 ? <ChipRow>{units.map((u) => <Chip key={u} label={u} active={(r?.unit ?? units[0]) === u} onPress={() => set({ reserves: { ...s.reserves, [v.item.id]: { qty: r?.qty ?? 0, unit: u } } })} />)}</ChipRow> : null}
          </Row>
          <Text style={type.caption}>Rule for this item{!own && level === 4 ? ` (now from its category: ${RULE_LABEL[rule.kind]})` : ''}</Text>
          <ChipRow>
            {SIMPLE_RULES.map((k) => <Chip key={k} label={RULE_LABEL[k]} active={(own?.kind ?? 'global') === k} onPress={() => setRule(k)} />)}
            {!more ? <Chip label="More rules…" onPress={() => setMore(true)} /> : null}
          </ChipRow>
          {more ? <ChipRow>{MORE_RULES.filter((k) => k !== 'day' || days.length).map((k) => <Chip key={k} label={RULE_LABEL[k]} active={own?.kind === k} onPress={() => setRule(k, k === 'day' ? { day: days[0] } : k === 'event' ? { event: 'ace-lord' } : {})} />)}</ChipRow> : null}
          {own?.kind === 'day' ? <ChipRow>{days.map((d) => <Chip key={d} label={d} active={own.day === d} onPress={() => setRule('day', { day: d })} />)}</ChipRow> : null}
          {own?.kind === 'event' ? <ChipRow>{events.filter((e) => ['ace-lord', 'arms-race', ROYAL_ID].includes(e.id) || e.id === own.event).map((e) => <Chip key={e.id} label={e.name} active={own.event === e.id} onPress={() => setRule('event', { event: e.id })} />)}</ChipRow> : null}
          {days.length ? <Text style={[type.caption, { color: palette.textMuted }]}>Scores: {days.map((d) => `${d} ${v.item.points[d]!.toLocaleString('en-US')}${v.item.verifiedDays.includes(d) ? '' : ' (unverified)'}`).join(' · ')} per {v.item.unit}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ readiness */

export function useReadiness(prefix: 'AL' | 'AR') {
  const [s] = useStrategy();
  const inv = useAppStore((x) => x.bagInventory);
  return useMemo(() => readiness(s, inv ?? {}, prefix), [s, inv, prefix]);
}

export function ReadinessPanel() {
  const [s, set] = useStrategy();
  const [prefix, setPrefix] = useState<'AL' | 'AR'>(s.preset === 'arms-race' ? 'AR' : 'AL');
  const r = useReadiness(prefix);
  const [openDay, setOpenDay] = useState<BagDayKey | null>(null);
  const setTarget = (k: BagDayKey, n: number) => { const t = { ...s.targets }; if (n > 0) t[k] = n; else delete t[k]; set({ targets: t }); };
  const all = overallState(r);
  return (
    <View>
      <Segmented options={['AL', 'AR'] as const} value={prefix} onChange={setPrefix} labels={{ AL: 'Ace Lord', AR: 'Arms Race' }} />
      <Text style={[type.body, { marginTop: space.sm, color: READY_COLOR[all.state], fontWeight: '700' }]}>{all.days ? READY_LABEL[all.state] : 'Set a points target for a day to see if you are ready'}</Text>
      <Text style={type.caption}>From the amounts you entered, above what you always keep. Each item counts on its best day only.{r.unknownItems ? ` ${r.unknownItems} item${r.unknownItems === 1 ? '' : 's'} not entered yet.` : ''}</Text>
      {r.days.map((d) => {
        const st = dayState(d);
        const open = openDay === d.key;
        const pts = d.points !== null ? `${d.points.toLocaleString('en-US')} pts` : d.knownPoints ? `at least ${d.knownPoints.toLocaleString('en-US')} pts` : d.actionsOnly ? 'Scores actions' : 'Not entered';
        return (
          <View key={d.key} style={{ paddingVertical: space.sm, borderTopWidth: 1, borderTopColor: palette.border }}>
            <Pressable onPress={() => setOpenDay(open ? null : d.key)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`Day ${d.day} ${d.label}: ${d.target ? READY_LABEL[st] : pts}`}>
              <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }} gap={4}>
                <Text style={[type.body, { fontWeight: '600', flexShrink: 1 }]}>Day {d.day}{d.key === 'AR6' ? '–7' : ''} · {d.label}</Text>
                <Text style={[type.caption, { color: d.target ? READY_COLOR[st] : palette.textSecondary }]}>{d.target ? `${READY_LABEL[st]} · ${pts} / ${d.target.toLocaleString('en-US')}` : pts}</Text>
              </Row>
              {d.ratio !== null ? <View style={{ marginTop: 4 }}><ProgressBar ratio={d.ratio} color={d.ratio >= 1 ? palette.success : palette.cyan} /></View> : null}
            </Pressable>
            {open ? (
              <View style={{ marginTop: space.xs, gap: 2 }}>
                {d.actionsOnly ? <Text style={type.caption}>Points come from actions (power, stamina), not items the app tracks.</Text> : null}
                {d.lines.map((l) => <Text key={l.item.id} style={type.caption}>{l.item.name}: {l.qty === null ? 'not entered' : `${formatQty(l.item, l.qty)} × ${l.perUnit.toLocaleString('en-US')} = ${(l.points ?? 0).toLocaleString('en-US')}`}{l.estimate ? ' (estimate)' : ''}</Text>)}
                {d.missing ? <Text style={[type.caption, { color: palette.gold }]}>{d.missing.toLocaleString('en-US')} points short{d.cover ? ` · about ${coverText(d)}` : ''}</Text> : null}
                <Text style={type.caption}>Your target for this day</Text>
                <Row style={{ flexWrap: 'wrap' }} gap={6}>
                  <NumberField name="Your target for this day" value={d.target ?? 0} onChange={(n) => setTarget(d.key, n)} width={130} suffix="pts" />
                  <ChipRow>{d.phases.slice(-3).map((p) => <Chip key={p.phase} label={`Phase ${p.phase} · ${(p.points / 1000).toLocaleString('en-US')}K`} active={d.target === p.points} onPress={() => setTarget(d.key, p.points)} />)}</ChipRow>
                </Row>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------------------------ briefing & notifications */

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const bad = draft !== null && draft !== '' && !isHHMM(draft);
  return (
    <View style={{ width: 110 }}>
      <Field label={label} value={draft ?? value} onChangeText={setDraft} placeholder="HH:MM" accessibilityLabel={label}
        onBlur={() => { if (draft !== null && (isHHMM(draft) || draft === '')) onChange(draft); setDraft(null); }} style={bad ? { borderColor: palette.danger } : undefined} />
    </View>
  );
}

export function DetailPicker() {
  const [s, set] = useStrategy();
  const cur = s.briefing.detail ?? 'standard';
  return (
    <View>
      {(['compact', 'standard', 'detailed'] as BriefingDetail[]).map((d) => <CheckRow key={d} radio label={DETAIL_LABEL[d]} help={DETAIL_HELP[d]} checked={cur === d} onPress={() => set({ briefing: { ...s.briefing, detail: d } })} />)}
    </View>
  );
}

export function BriefingTimes() {
  const [s, set] = useStrategy();
  const b = s.briefing;
  const pb = (p: Partial<typeof b>) => set({ briefing: { ...b, ...p } });
  return (
    <View>
      <Text style={type.caption}>Your usual times, in this device's time zone (24-hour). The briefing changes through the day: first look, later check-ins, evening and before bed.</Text>
      <Row style={{ flexWrap: 'wrap', marginTop: space.xs }}>
        {[0, 1, 2, 3].map((i) => <TimeField key={i} label={`Login ${i + 1}`} value={b.logins[i] ?? ''} onChange={(v) => { const l = [...b.logins]; l[i] = v; pb({ logins: l.filter(isHHMM) }); }} />)}
      </Row>
      <Row style={{ flexWrap: 'wrap' }}>
        <TimeField label="Bedtime" value={b.bedtime} onChange={(v) => v && pb({ bedtime: v })} />
      </Row>
    </View>
  );
}

const NOTIFY_KEYS: NotifyKey[] = ['briefing', 'mode', 'upcoming', 'scoring', 'tomorrow', 'evening'];
export function NotificationsEditor({ only }: { only?: NotifyKey[] }) {
  const [s, set] = useStrategy();
  const b = s.briefing;
  const web = Platform.OS === 'web';
  const keys = only ?? NOTIFY_KEYS;
  return (
    <View>
      <Text style={type.caption}>{web ? 'Notifications work in the Android app. Your choices are saved for when you use it.' : 'All off until you turn them on.'}</Text>
      {keys.map((k) => (
        <Row key={k} style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
          <Text style={[type.body, { flex: 1 }]}>{NOTIFY_LABEL[k]}</Text>
          <Switch value={b.notify[k]} onValueChange={(on) => set({ briefing: { ...b, notify: { ...b.notify, [k]: on } } })} accessibilityLabel={NOTIFY_LABEL[k]} />
        </Row>
      ))}
      {b.notify.briefing ? <Row style={{ flexWrap: 'wrap' }}><TimeField label="Briefing at" value={b.briefingAt} onChange={(v) => v && set({ briefing: { ...b, briefingAt: v } })} /></Row> : null}
      {!only ? (
        <>
          <Row style={{ justifyContent: 'space-between', marginTop: space.sm }}>
            <Text style={[type.body, { flex: 1 }]}>Quiet hours</Text>
            <Switch value={b.quiet.on} onValueChange={(on) => set({ briefing: { ...b, quiet: { ...b.quiet, on } } })} accessibilityLabel="Quiet hours" />
          </Row>
          {b.quiet.on ? <Row style={{ flexWrap: 'wrap' }}><TimeField label="From" value={b.quiet.from} onChange={(v) => v && set({ briefing: { ...b, quiet: { ...b.quiet, from: v } } })} /><TimeField label="To" value={b.quiet.to} onChange={(v) => v && set({ briefing: { ...b, quiet: { ...b.quiet, to: v } } })} /></Row> : null}
          <Text style={[type.caption, { marginTop: space.xs }]}>Anything due in quiet hours waits until they end. Expiry warnings and reached targets show in your briefing on Home.</Text>
          <View style={{ marginTop: space.sm, maxWidth: 240 }}><Stepper label="Most strategy notifications a day" value={b.maxPerDay} min={0} max={10} onChange={(n) => set({ briefing: { ...b, maxPerDay: n } })} /></View>
        </>
      ) : null}
    </View>
  );
}

export function DurationsEditor() {
  const [s, set] = useStrategy();
  return (
    <View>
      <Text style={type.caption}>Used for “I only have N minutes”. Rough guesses until you change them.</Text>
      {checklistTemplate.map((t) => (
        <Row key={t.id} style={{ justifyContent: 'space-between', paddingVertical: 2 }}>
          <Text style={[type.body, { flex: 1 }]} numberOfLines={2}>{t.label}</Text>
          <NumberField name={`Minutes for ${t.label}`} value={s.durations[t.id] ?? TASK_MINUTES[t.id] ?? 2} onChange={(n) => set({ durations: { ...s.durations, [t.id]: n } })} width={90} suffix="min" max={600} />
        </Row>
      ))}
    </View>
  );
}

export function AutomationEditor() {
  const [s, set] = useStrategy();
  return (
    <View>
      <Text style={type.caption}>Each one is WHEN → IF → THEN. They only change the suggested mode, warnings and notifications; they never change your plan, and one can't set off another.</Text>
      {rulesFor(s).map((r) => (
        <Row key={r.template} style={{ justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: space.sm, borderTopWidth: 1, borderTopColor: palette.border }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={type.caption}><Text style={{ fontWeight: '700', color: palette.gold }}>WHEN </Text>{r.t.when}</Text>
            <Text style={type.caption}><Text style={{ fontWeight: '700', color: palette.cyan }}>IF </Text>{r.t.conditions}</Text>
            <Text style={type.caption}><Text style={{ fontWeight: '700', color: palette.success }}>THEN </Text>{r.t.actions}</Text>
            {r.t.needsNotify && !s.briefing.notify[r.t.needsNotify as NotifyKey] ? <Text style={[type.caption, { color: palette.textMuted }]}>Its notification is off.</Text> : null}
          </View>
          <Switch value={r.on} onValueChange={(on) => set({ automations: toggleRule(s.automations, r.template, on) })} accessibilityLabel={`${r.t.when}: ${r.on ? 'on' : 'off'}`} />
        </Row>
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ change today's plan */

const OVERRIDE_MODES: Mode[] = ['saving', 'spending', 'protected'];
const OVERRIDE_ENDS: { end: Override['end']; label: string }[] = [{ end: 'reset', label: 'Until reset' }, { end: 'event-start', label: 'Until my event starts' }, { end: 'event-end', label: 'Until my event ends' }, { end: 'time', label: '24 hours' }];
const OV_LABEL: Record<Mode, string> = { saving: 'Save today', spending: 'Spend today', protected: 'Protect everything', preparing: 'Prepare', custom: 'Custom' };

/** Live overrides with an End now button (also shown on the Overview). */
export function ActiveOverrides() {
  const [s, set] = useStrategy();
  const now = useNow(30_000).getTime();
  const live = s.overrides.filter((o) => o.until > now);
  if (!live.length) return null;
  return (
    <View>
      {live.map((o) => (
        <Row key={o.id} style={{ justifyContent: 'space-between', paddingVertical: 4, flexWrap: 'wrap' }}>
          <Text style={[type.body, { flex: 1, minWidth: 180 }]}>{o.mode ? OV_LABEL[o.mode] ?? MODE_LABEL[o.mode] : o.allow ? 'Allow' : 'Hold'}{o.item ? ` · ${o.item}` : ''} until {new Date(o.until).toUTCString().slice(0, 22)} UTC</Text>
          <Button compact variant="secondary" label="End now" onPress={() => set({ overrides: s.overrides.filter((x) => x.id !== o.id) })} />
        </Row>
      ))}
    </View>
  );
}

export function OverrideEditor() {
  const [s, set] = useStrategy();
  const now = useNow(30_000);
  const anchors = useAppStore(useShallow((x) => ({ aceLordAnchorWeek: x.aceLordAnchorWeek, rotationAnchorWeek: x.rotationAnchorWeek })));
  const [mode, setMode] = useState<Mode>('protected');
  const [end, setEnd] = useState<Override['end']>('reset');
  const apply = () => {
    const until = overrideEnd(end, now, anchors, s);
    const o: Override = { id: `o${now.getTime().toString(36)}`, mode, until, end, set: now.getTime() };
    set({ overrides: [...s.overrides.filter((x) => x.until > now.getTime() && !(x.mode && !x.item)), o] });
  };
  return (
    <View>
      <Text style={type.caption}>A short change that ends by itself. Your plan stays as it is. Never-spend rules and amounts to keep still apply.</Text>
      <ActiveOverrides />
      <ChipRow>{OVERRIDE_MODES.map((m) => <Chip key={m} label={OV_LABEL[m]} active={mode === m} onPress={() => setMode(m)} />)}</ChipRow>
      <ChipRow>{OVERRIDE_ENDS.map((e) => <Chip key={e.end} label={e.label} active={end === e.end} onPress={() => setEnd(e.end)} />)}</ChipRow>
      <View style={{ marginTop: space.sm, alignSelf: 'flex-start' }}><Button label="Change today's plan" onPress={apply} compact /></View>
    </View>
  );
}

/** Quick protection shortcuts (kept from the earlier setup), under Advanced. */
export function ProtectionShortcuts() {
  const [s, set] = useStrategy();
  const materials: CategoryId[] = ['speedups', 'shards', 'scrolls', 'bond', 'stamina-ap', 'draconic', 'dragon', 'gear', 'rune', 'totem', 'holystone'];
  const ask = (title: string, patch: Partial<StrategySettings>) => {
    const has = Object.keys(s.categoryRules).length > 0;
    if (has) confirmAsk(title, 'This replaces your current category rules. Item rules and amounts to keep stay as they are.', () => set(patch)); else set(patch);
  };
  return (
    <View style={{ gap: space.xs }}>
      <Button compact variant="secondary" label="Keep all materials for Ace Lord" onPress={() => ask('Keep all materials for Ace Lord?', { categoryRules: Object.fromEntries(materials.map((c) => [c, { kind: 'ace-lord' } as ItemRule])) })} />
      <Button compact variant="secondary" label="Keep all materials for Arms Race" onPress={() => ask('Keep all materials for Arms Race?', { categoryRules: Object.fromEntries(materials.map((c) => [c, { kind: 'arms-race' } as ItemRule])) })} />
      <Button compact variant="ghost" label="Clear all category rules" onPress={() => ask('Clear category rules?', { categoryRules: {} })} />
      <Text style={type.caption}>Current: {styleLabel(s.preset)}.</Text>
    </View>
  );
}

