/**
 * Personal Strategy: one screen for the player's own saving and spending plan (per profile). Tabs: Overview,
 * Strategy, Items, Readiness, Briefing and Rules. A five-step setup runs only when the player asks for it.
 */
import { useMemo, useState } from 'react';
import { Platform, Pressable, Switch, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router';
import { Lock, LockOpen, Search, TriangleAlert } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import { Badge, Button, Card, Chip, ChipRow, Field, NumberField, ProgressBar, Row, Screen, SectionHeader, Segmented, Stepper } from '@/components/ui';
import { palette, radius, space, tint, type } from '@/theme';
import { useAppStore } from '@/store/useAppStore';
import { useEvents } from '@/store/useLiveData';
import { useNow } from '@/store/useNow';
import { checklistTemplate } from '@/data/seed';
import type { BagDayKey, TroopFocus } from '@/types/game';
import { CATEGORIES, CATEGORY_LABEL, formatQty, type CategoryId } from '@/lib/strategy/catalog';
import { CYCLE_NAME, overrideEnd, participation, ROYAL_ID, ruleFor, VERDICT_LABEL, type ItemVerdict } from '@/lib/strategy/engine';
import { readiness, coverText } from '@/lib/strategy/readiness';
import { rulesFor, toggleRule } from '@/lib/strategy/automation';
import { TASK_MINUTES } from '@/lib/strategy/briefing';
import {
  isHHMM, MODE_LABEL, normaliseStrategy, NOTIFY_LABEL, PARTICIPATION_LABEL, PARTICIPATIONS, PRESET_HELP, PRESET_LABEL, PRESETS, PRIORITY_LABEL, RULE_KINDS, RULE_LABEL, TROOP_PICKS,
  type ItemRule, type Mode, type NotifyKey, type Override, type Participation, type ProgressPriority, type ReserveUnit, type StrategySettings, type TroopPick,
} from '@/lib/strategy/types';
import { useStrategyView } from '@/components/strategy/useStrategy';
import { ModeBadge, MODE_COLOR } from '@/components/strategy/DailyBriefing';

type Tab = 'overview' | 'strategy' | 'items' | 'readiness' | 'briefing' | 'rules';
const TABS: Tab[] = ['overview', 'strategy', 'items', 'readiness', 'briefing', 'rules'];
const TAB_LABEL: Record<Tab, string> = { overview: 'Overview', strategy: 'Strategy', items: 'Items', readiness: 'Readiness', briefing: 'Briefing', rules: 'Rules' };
const VERDICT_COLOR: Record<ItemVerdict['verdict'], string> = { use: palette.success, save: palette.gold, protected: palette.cyan, reserve: palette.cyan, check: palette.textSecondary, idle: palette.textMuted };
const AL_DAYS: BagDayKey[] = ['AL1', 'AL2', 'AL3', 'AL4', 'AL5', 'AL6', 'AL7'];
const AR_DAYS: BagDayKey[] = ['AR1', 'AR2', 'AR3', 'AR4', 'AR5', 'AR6'];

function useStrategy(): [StrategySettings, (p: Partial<StrategySettings>) => void] {
  const s = useAppStore((x) => x.strategy);
  const set = useAppStore((x) => x.setStrategy);
  return [useMemo(() => normaliseStrategy(s), [s]), set];
}

export default function StrategyScreen() {
  const params = useLocalSearchParams<{ tab?: string; item?: string; setup?: string }>();
  const [s] = useStrategy();
  const [tab, setTab] = useState<Tab>(TABS.includes(params.tab as Tab) ? (params.tab as Tab) : 'overview');
  const [setup, setSetup] = useState(params.setup === '1' || params.tab === 'setup');
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Personal Strategy' }} />
      {setup ? <Setup onDone={() => { setSetup(false); setTab('overview'); }} /> : !s.configured ? <Intro onStart={() => setSetup(true)} /> : (
        <>
          <ScrollTabs value={tab} onChange={setTab} />
          {tab === 'overview' ? <Overview onSetup={() => setSetup(true)} /> : null}
          {tab === 'strategy' ? <StrategyTab /> : null}
          {tab === 'items' ? <ItemsTab focus={params.item} /> : null}
          {tab === 'readiness' ? <ReadinessTab /> : null}
          {tab === 'briefing' ? <BriefingTab /> : null}
          {tab === 'rules' ? <RulesTab /> : null}
        </>
      )}
    </Screen>
  );
}

function ScrollTabs({ value, onChange }: { value: Tab; onChange: (t: Tab) => void }) {
  return <View style={{ marginTop: space.sm }}><ChipRow>{TABS.map((t) => <Chip key={t} label={TAB_LABEL[t]} active={value === t} onPress={() => onChange(t)} />)}</ChipRow></View>;
}

/* ------------------------------------------------------------------ Intro & setup */

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <Card style={{ marginTop: space.md }}>
      <Text style={type.heading}>Your own saving and spending plan</Text>
      <Text style={[type.body, { marginTop: space.xs }]}>Tell Frozen Codex which events you spend in, what to protect and how much to keep. Home then shows a daily briefing: what to use today, what to save and why.</Text>
      <Text style={[type.caption, { marginTop: space.xs }]}>Five short steps, all optional and changeable later. Until you set it up, the app works exactly as before. Everything stays on this device (and in your own backups).</Text>
      <View style={{ marginTop: space.md }}><Button label="Set up my strategy" onPress={onStart} /></View>
    </Card>
  );
}

const SETUP_STEPS = ['Troops', 'Events', 'Your events', 'Protection', 'Briefing'];
function Setup({ onDone }: { onDone: () => void }) {
  const [s, set] = useStrategy();
  const [step, setStep] = useState(0);
  const finish = () => { set({ configured: true, setAt: Date.now() }); onDone(); };
  return (
    <View style={{ marginTop: space.md }}>
      <Text style={type.caption}>Step {step + 1} of {SETUP_STEPS.length} · {SETUP_STEPS[step]}</Text>
      <ProgressBar ratio={(step + 1) / SETUP_STEPS.length} />
      <View style={{ marginTop: space.md }}>
        {step === 0 ? <TroopEditor /> : null}
        {step === 1 ? <PresetEditor /> : null}
        {step === 2 ? <EventEditor coreOnly /> : null}
        {step === 3 ? <ProtectionPresets /> : null}
        {step === 4 ? <BriefingTimes /> : null}
      </View>
      <Row style={{ marginTop: space.lg, flexWrap: 'wrap' }}>
        {step > 0 ? <Button label="Back" variant="secondary" onPress={() => setStep(step - 1)} /> : null}
        {step < SETUP_STEPS.length - 1 ? <Button label="Next" onPress={() => setStep(step + 1)} /> : <Button label="Finish" onPress={finish} />}
        <Button label={s.configured ? 'Close' : 'Set up later'} variant="ghost" onPress={() => (s.configured ? onDone() : router.back())} />
      </Row>
    </View>
  );
}

/* ------------------------------------------------------------------ Overview */

const OVERRIDE_MODES: Mode[] = ['saving', 'spending', 'protected'];
const OVERRIDE_ENDS: { end: Override['end']; label: string }[] = [{ end: 'reset', label: 'Until reset' }, { end: 'event-start', label: 'Until my event starts' }, { end: 'event-end', label: 'Until my event ends' }, { end: 'time', label: '24 hours' }];

function Overview({ onSetup }: { onSetup: () => void }) {
  const view = useStrategyView();
  const [s, set] = useStrategy();
  const now = useNow(30_000);
  const anchors = useAppStore(useShallow((x) => ({ aceLordAnchorWeek: x.aceLordAnchorWeek, rotationAnchorWeek: x.rotationAnchorWeek })));
  const [ovMode, setOvMode] = useState<Mode>('protected');
  const [ovEnd, setOvEnd] = useState<Override['end']>('reset');
  const live = s.overrides.filter((o) => o.until > now.getTime());
  const counts = (['use', 'check', 'save', 'protected', 'reserve'] as const).map((k) => [k, view.items.filter((x) => x.verdict === k && (x.owned ?? 1) > 0).length] as const).filter(([, n]) => n);
  const apply = () => {
    const until = overrideEnd(ovEnd, now, anchors, s);
    const o: Override = { id: `o${now.getTime().toString(36)}`, mode: ovMode, until, end: ovEnd, set: now.getTime() };
    set({ overrides: [...s.overrides.filter((x) => x.until > now.getTime() && !(x.mode && !x.item)), o] });
  };
  return (
    <View>
      <Card style={{ marginTop: space.md }} accent={MODE_COLOR[view.mode]}>
        <ModeBadge mode={view.mode} label={MODE_LABEL[view.mode]} />
        <Text style={[type.body, { marginTop: space.xs }]}>{view.modeReason}</Text>
        <Text style={[type.caption, { marginTop: space.xs }]}>Today: {view.week.label || CYCLE_NAME[view.week.cycle]} · Tomorrow: {view.tomorrow.label}</Text>
        {!view.certain ? <Text style={[type.caption, { color: palette.gold, marginTop: 4 }]}>Your Ace Lord / Arms Race week isn't confirmed. Confirm it on the Ace Lord event page so advice isn't a guess.</Text> : null}
        {counts.length ? <Row style={{ flexWrap: 'wrap', marginTop: space.sm }} gap={6}>{counts.map(([k, n]) => <Badge key={k} label={`${n} ${VERDICT_LABEL[k].toLowerCase()}`} color={VERDICT_COLOR[k]} />)}</Row> : null}
      </Card>

      {view.conflicts.length ? <SectionHeader title="Needs a decision" icon={TriangleAlert} /> : null}
      {view.conflicts.map((c) => (
        <Card key={c.id} accent={palette.danger}>
          <Text style={[type.body, { fontWeight: '700' }]}>{c.title}</Text>
          <Text style={type.caption}>{c.detail}</Text>
          <Pressable onPress={() => router.push(c.fix.href as Href)}><Text style={[type.caption, { color: palette.cyan, marginTop: 4 }]}>{c.fix.label} →</Text></Pressable>
        </Card>
      ))}

      <SectionHeader title="Temporary override" subtitle="Changes today's advice only. It ends by itself; your settings stay as they are." />
      <Card>
        {live.map((o) => (
          <Row key={o.id} style={{ justifyContent: 'space-between', marginBottom: space.sm }}>
            <Text style={[type.body, { flex: 1 }]}>{o.mode ? MODE_LABEL[o.mode] : o.allow ? 'Allow' : 'Hold'}{o.item ? ` · ${o.item}` : ''} until {new Date(o.until).toUTCString().slice(0, 22)} UTC</Text>
            <Button compact variant="secondary" label="End now" onPress={() => set({ overrides: s.overrides.filter((x) => x.id !== o.id) })} />
          </Row>
        ))}
        <Text style={type.caption}>Mode</Text>
        <ChipRow>{OVERRIDE_MODES.map((m) => <Chip key={m} label={MODE_LABEL[m]} active={ovMode === m} onPress={() => setOvMode(m)} />)}</ChipRow>
        <Text style={[type.caption, { marginTop: space.xs }]}>Ends</Text>
        <ChipRow>{OVERRIDE_ENDS.map((e) => <Chip key={e.end} label={e.label} active={ovEnd === e.end} onPress={() => setOvEnd(e.end)} />)}</ChipRow>
        <View style={{ marginTop: space.sm }}><Button label="Apply override" onPress={apply} compact /></View>
      </Card>

      <SectionHeader title="Setup" />
      <Row style={{ flexWrap: 'wrap' }}>
        <Button label="Run setup again" variant="secondary" onPress={onSetup} compact />
        <Button label="Turn off Personal Strategy" variant="ghost" onPress={() => set({ configured: false })} compact />
      </Row>
      <Text style={[type.caption, { marginTop: space.xs }]}>Turning it off brings back Today's Focus and the usual advice. Your settings are kept for later.</Text>
    </View>
  );
}

/* ------------------------------------------------------------------ Strategy tab */

function StrategyTab() {
  return (
    <View>
      <SectionHeader title="Troop types" />
      <TroopEditor />
      <SectionHeader title="Event strategy" />
      <PresetEditor />
      <SectionHeader title="Events" subtitle="How you take part in each event. Hidden events stay in the calendar." />
      <EventEditor />
      <SectionHeader title="Progression priorities" subtitle="Tap in the order you care about them." />
      <PriorityEditor />
    </View>
  );
}

function TroopEditor() {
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
    <Card>
      <Text style={type.caption}>Main troop type (the same setting as your profile's troop type)</Text>
      <ChipRow>
        {TROOP_PICKS.map((t) => <Chip key={t} label={t} active={main === t && s.troop.style === 'single'} onPress={() => pickMain(t, 'single')} />)}
        <Chip label="Mixed" active={focus === 'All' && s.troop.style === 'mixed'} onPress={() => pickMain('All', 'mixed')} />
        <Chip label="No preference" active={focus === 'All' && s.troop.style !== 'mixed'} onPress={() => pickMain('All', 'none')} />
      </ChipRow>
      <Text style={[type.caption, { marginTop: space.sm }]}>Secondary troop type</Text>
      <ChipRow>
        <Chip label="None" active={!s.troop.second} onPress={() => set({ troop: { ...s.troop, second: null } })} />
        {TROOP_PICKS.filter((t) => t !== main).map((t) => <Chip key={t} label={t} active={s.troop.second === t} onPress={() => set({ troop: { ...s.troop, second: t, order: [...(main ? [main] : []), t, ...TROOP_PICKS.filter((x) => x !== main && x !== t)] } })} />)}
      </ChipRow>
      {s.troop.order.length ? <Text style={[type.caption, { marginTop: space.xs }]}>Priority order: {s.troop.order.join(' → ')}</Text> : null}
    </Card>
  );
}

function PresetEditor() {
  const [s, set] = useStrategy();
  return (
    <Card>
      <ChipRow>{PRESETS.map((p) => <Chip key={p} label={PRESET_LABEL[p]} active={s.preset === p} onPress={() => set({ preset: p })} />)}</ChipRow>
      <Text style={[type.caption, { marginTop: space.xs }]}>{PRESET_HELP[s.preset]}</Text>
      <Row style={{ justifyContent: 'space-between', marginTop: space.sm }}>
        <Text style={[type.body, { flex: 1 }]}>Still recommend free rewards in events I don't spend in</Text>
        <Switch value={s.freeRewards} onValueChange={(v) => set({ freeRewards: v })} accessibilityLabel="Recommend free rewards" />
      </Row>
    </Card>
  );
}

function EventEditor({ coreOnly }: { coreOnly?: boolean }) {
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
    return q ? [...first.filter((e) => e.name.toLowerCase().includes(q.toLowerCase())), ...rest] : [...first, ...rest.slice(0, 12)];
  }, [events, q, coreOnly]);
  const setP = (id: string, p: Participation) => { const next = { ...s.events }; if (p === 'global') delete next[id]; else next[id] = p; set({ events: next }); };
  return (
    <View>
      {!coreOnly ? <Row style={{ marginBottom: space.sm }}><Search size={16} color={palette.textMuted} /><Field placeholder="Search events" value={q} onChangeText={setQ} accessibilityLabel="Search events" /></Row> : null}
      {list.map((e) => {
        const own = s.events[e.id] ?? 'global';
        const eff = participation(s, e.id);
        return (
          <Card key={e.id} style={{ padding: space.sm }}>
            <Pressable onPress={() => setOpen(open === e.id ? null : e.id)} accessibilityRole="button" accessibilityState={{ expanded: open === e.id }} accessibilityLabel={`${e.name}: ${PARTICIPATION_LABEL[eff]}`}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={[type.body, { flex: 1, fontWeight: '600' }]}>{e.name}</Text>
                <Text style={[type.caption, { color: own === 'global' ? palette.textSecondary : palette.cyan, flexShrink: 1, textAlign: 'right' }]}>{own === 'global' ? `${PARTICIPATION_LABEL[eff]} (strategy)` : PARTICIPATION_LABEL[own]}</Text>
              </Row>
            </Pressable>
            {open === e.id || coreOnly ? <ChipRow>{PARTICIPATIONS.map((p) => <Chip key={p} label={PARTICIPATION_LABEL[p]} active={own === p} onPress={() => setP(e.id, p)} />)}</ChipRow> : null}
          </Card>
        );
      })}
      {!coreOnly && !q ? <Text style={type.caption}>Search to find any other event.</Text> : null}
    </View>
  );
}

const PRIORITIES: ProgressPriority[] = ['heroes', 'buildings', 'research', 'equipment', 'troops', 'dragon'];
function PriorityEditor() {
  const [s, set] = useStrategy();
  const toggle = (p: ProgressPriority) => set({ priorities: s.priorities.includes(p) ? s.priorities.filter((x) => x !== p) : [...s.priorities, p] });
  return (
    <Card>
      <ChipRow>{PRIORITIES.map((p) => { const i = s.priorities.indexOf(p); return <Chip key={p} label={i >= 0 ? `${i + 1}. ${PRIORITY_LABEL[p]}` : PRIORITY_LABEL[p]} active={i >= 0} onPress={() => toggle(p)} />; })}</ChipRow>
    </Card>
  );
}

/* ------------------------------------------------------------------ Items tab */

const RESERVE_UNITS_MIN: ReserveUnit[] = ['minutes', 'hours', 'days'];
function ProtectionPresets() {
  const [s, set] = useStrategy();
  const materialCats: CategoryId[] = ['speedups', 'shards', 'scrolls', 'bond', 'stamina-ap', 'draconic', 'dragon', 'gear', 'rune', 'totem', 'holystone'];
  const presets: { label: string; help: string; apply: () => void }[] = [
    { label: 'Follow my event strategy', help: 'No extra rules: items are saved or used by your event strategy.', apply: () => set({ categoryRules: {} }) },
    { label: 'Keep materials for Ace Lord', help: 'Every material category is only recommended on Ace Lord days.', apply: () => set({ categoryRules: Object.fromEntries(materialCats.map((c) => [c, { kind: 'ace-lord' } as ItemRule])) }) },
    { label: 'Keep materials for Arms Race', help: 'Every material category is only recommended on Arms Race days.', apply: () => set({ categoryRules: Object.fromEntries(materialCats.map((c) => [c, { kind: 'arms-race' } as ItemRule])) }) },
    { label: 'Never spend Diamonds', help: 'Diamonds are never recommended.', apply: () => set({ categoryRules: { ...s.categoryRules, diamonds: { kind: 'never' } } }) },
  ];
  const r = s.reserves.speedUniversal;
  return (
    <View>
      <Card>
        <Text style={type.body}>Quick protection</Text>
        {presets.map((p) => (
          <Pressable key={p.label} onPress={p.apply} accessibilityRole="button" style={{ paddingVertical: space.xs }}>
            <Text style={[type.body, { color: palette.cyan }]}>{p.label}</Text>
            <Text style={type.caption}>{p.help}</Text>
          </Pressable>
        ))}
      </Card>
      <Card>
        <Text style={type.body}>Universal Speedup reserve</Text>
        <Text style={type.caption}>Never recommend going below this. Many players keep some for emergencies.</Text>
        <Row style={{ marginTop: space.xs, flexWrap: 'wrap' }}>
          <NumberField value={r?.qty ?? 0} onChange={(n) => set({ reserves: { ...s.reserves, speedUniversal: { qty: n, unit: r?.unit ?? 'days' } } })} width={110} />
          <ChipRow>{RESERVE_UNITS_MIN.map((u) => <Chip key={u} label={u} active={(r?.unit ?? 'days') === u} onPress={() => set({ reserves: { ...s.reserves, speedUniversal: { qty: r?.qty ?? 0, unit: u } } })} />)}</ChipRow>
        </Row>
      </Card>
    </View>
  );
}

function ItemsTab({ focus }: { focus?: string }) {
  const view = useStrategyView();
  const [s, set] = useStrategy();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<CategoryId | 'all'>('all');
  const [open, setOpen] = useState<string | null>(focus ?? null);
  const rows = view.items.filter((v) => (cat === 'all' || v.item.category === cat) && (!q || v.item.name.toLowerCase().includes(q.toLowerCase())));
  const bulk = (rule: ItemRule | null) => {
    if (cat !== 'all') { const next = { ...s.categoryRules }; if (rule) next[cat] = rule; else delete next[cat]; set({ categoryRules: next }); return; }
    const next = { ...s.itemRules };
    for (const v of rows) { if (rule) next[v.item.id] = rule; else delete next[v.item.id]; }
    set({ itemRules: next });
  };
  return (
    <View>
      <SectionHeader title="Quick protection" />
      <ProtectionPresets />
      <SectionHeader title="Items" subtitle="Rules and reserves only change advice inside Frozen Codex. Enter amounts to see exact numbers; blank means not entered." />
      <Row><Search size={16} color={palette.textMuted} /><Field placeholder="Search items" value={q} onChangeText={setQ} accessibilityLabel="Search items" /></Row>
      <View style={{ marginTop: space.sm }}><ChipRow>
        <Chip label="All" active={cat === 'all'} onPress={() => setCat('all')} />
        {CATEGORIES.map((c) => <Chip key={c} label={CATEGORY_LABEL[c]} active={cat === c} onPress={() => setCat(c)} />)}
      </ChipRow></View>
      <Row style={{ flexWrap: 'wrap', marginVertical: space.sm }} gap={6}>
        <Text style={type.caption}>{cat === 'all' ? `All ${rows.length} shown:` : `${CATEGORY_LABEL[cat]} (category rule):`}</Text>
        <Button compact variant="secondary" label="Protect" onPress={() => bulk({ kind: 'protected' })} />
        <Button compact variant="secondary" label="Never spend" onPress={() => bulk({ kind: 'never' })} />
        <Button compact variant="ghost" label="Follow strategy" onPress={() => bulk(null)} />
      </Row>
      {cat !== 'all' ? <Text style={type.caption}>Category rule: {RULE_LABEL[s.categoryRules[cat]?.kind ?? 'global']}. An item's own rule comes first.</Text> : null}
      {rows.map((v) => <ItemRow key={v.item.id} v={v} open={open === v.item.id} onToggle={() => setOpen(open === v.item.id ? null : v.item.id)} />)}
    </View>
  );
}

function ItemRow({ v, open, onToggle }: { v: ItemVerdict; open: boolean; onToggle: () => void }) {
  const [s, set] = useStrategy();
  const events = useEvents();
  const setQty = useAppStore((x) => x.setBagQty);
  const { rule, level } = ruleFor(s, v.item);
  const locked = v.verdict === 'protected' || v.verdict === 'save' || v.verdict === 'reserve';
  const Icon = locked ? Lock : LockOpen;
  const own = s.itemRules[v.item.id];
  const r = s.reserves[v.item.id];
  const units = v.item.reserveUnits;
  const setRule = (k: ItemRule['kind'], extra: Partial<ItemRule> = {}) => { const next = { ...s.itemRules }; if (k === 'global') delete next[v.item.id]; else next[v.item.id] = { kind: k, ...extra }; set({ itemRules: next }); };
  const clearQty = () => { const inv = { ...useAppStore.getState().bagInventory }; delete inv[v.item.id]; useAppStore.setState({ bagInventory: inv }); };
  const days = Object.keys(v.item.points) as BagDayKey[];
  const num = (n: number | null) => (n === null ? '—' : formatQty(v.item, n));
  return (
    <Card style={{ padding: space.sm }}>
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
        <View style={{ marginTop: space.sm, gap: space.xs }}>
          <Row style={{ flexWrap: 'wrap' }} gap={space.md}>
            <Text style={type.caption}>Owned {num(v.owned)}</Text>
            <Text style={type.caption}>Reserve {v.reserve ? formatQty(v.item, v.reserve) : 'none'}</Text>
            <Text style={type.caption}>Available {num(v.available)}</Text>
            {v.verdict === 'use' ? <Text style={[type.caption, { color: palette.success }]}>Use {num(v.recommend)} · then {num(v.remaining)} left</Text> : null}
          </Row>
          {v.item.id.startsWith('cur:') || v.item.id === 'diamonds' || v.item.bag ? (
            <Row style={{ flexWrap: 'wrap' }}>
              {v.owned === null ? <Button compact variant="secondary" label="Enter amount" onPress={() => setQty(v.item.id, 0)} /> : (
                <>
                  <NumberField label={`Owned (${v.item.unit === 'minute' ? 'minutes' : v.item.unit + 's'})`} value={v.owned} onChange={(n) => setQty(v.item.id, n)} width={160} />
                  <Button compact variant="ghost" label="Clear" onPress={clearQty} />
                </>
              )}
            </Row>
          ) : null}
          <Text style={type.caption}>Minimum reserve</Text>
          <Row style={{ flexWrap: 'wrap' }}>
            <NumberField value={r?.qty ?? 0} onChange={(n) => { const next = { ...s.reserves }; if (n > 0) next[v.item.id] = { qty: n, unit: r?.unit ?? units[0]! }; else delete next[v.item.id]; set({ reserves: next }); }} width={110} decimal={units[0] !== 'count'} />
            {units.length > 1 ? <ChipRow>{units.map((u) => <Chip key={u} label={u} active={(r?.unit ?? units[0]) === u} onPress={() => set({ reserves: { ...s.reserves, [v.item.id]: { qty: r?.qty ?? 0, unit: u } } })} />)}</ChipRow> : null}
          </Row>
          <Text style={type.caption}>Spending rule{!own && level === 4 ? ` (from category: ${RULE_LABEL[rule.kind]})` : ''}</Text>
          <ChipRow>{RULE_KINDS.filter((k) => k !== 'day' || days.length).map((k) => <Chip key={k} label={RULE_LABEL[k]} active={(own?.kind ?? 'global') === k} onPress={() => setRule(k, k === 'day' ? { day: days[0] } : k === 'event' ? { event: 'ace-lord' } : {})} />)}</ChipRow>
          {own?.kind === 'day' ? <ChipRow>{days.map((d) => <Chip key={d} label={d} active={own.day === d} onPress={() => setRule('day', { day: d })} />)}</ChipRow> : null}
          {own?.kind === 'event' ? <ChipRow>{events.filter((e) => ['ace-lord', 'arms-race', ROYAL_ID].includes(e.id) || e.id === own.event).map((e) => <Chip key={e.id} label={e.name} active={own.event === e.id} onPress={() => setRule('event', { event: e.id })} />)}</ChipRow> : null}
          {Object.keys(v.item.points).length ? <Text style={[type.caption, { color: palette.textMuted }]}>Scores: {days.map((d) => `${d} ${v.item.points[d]!.toLocaleString('en-US')}${v.item.verifiedDays.includes(d) ? '' : ' (unverified)'}`).join(' · ')} per {v.item.unit}</Text> : null}
        </View>
      ) : null}
    </Card>
  );
}

/* ------------------------------------------------------------------ Readiness */

function ReadinessTab() {
  const [s, set] = useStrategy();
  const inv = useAppStore((x) => x.bagInventory);
  const [prefix, setPrefix] = useState<'AL' | 'AR'>(s.preset === 'arms-race' ? 'AR' : 'AL');
  const r = useMemo(() => readiness(s, inv ?? {}, prefix), [s, inv, prefix]);
  const setTarget = (k: BagDayKey, n: number) => { const t = { ...s.targets }; if (n > 0) t[k] = n; else delete t[k]; set({ targets: t }); };
  return (
    <View>
      <View style={{ marginTop: space.md }}><Segmented options={['AL', 'AR'] as const} value={prefix} onChange={setPrefix} labels={{ AL: 'Ace Lord', AR: 'Arms Race' }} /></View>
      <Text style={[type.caption, { marginTop: space.sm }]}>From your saved items above your reserves. Each item counts on its best day only, so nothing is counted twice. Set a target per day (or pick a phase) to see a percentage.</Text>
      {r.overall !== null ? <Text style={[type.heading, { marginTop: space.sm }]}>Overall {Math.round(r.overall * 100)}% ready</Text> : null}
      {r.unknownItems ? <Text style={[type.caption, { color: palette.gold }]}>{r.unknownItems} item{r.unknownItems === 1 ? '' : 's'} not entered yet: totals that need them aren't shown. Enter amounts in Items.</Text> : null}
      {r.days.map((d) => (
        <Card key={d.key} style={{ padding: space.sm }}>
          <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Text style={[type.body, { fontWeight: '700' }]}>Day {d.day}{d.key === 'AR6' ? '–7' : ''} · {d.label}</Text>
            <Text style={type.caption}>{d.points !== null ? `${d.points.toLocaleString('en-US')} pts` : d.knownPoints ? `at least ${d.knownPoints.toLocaleString('en-US')} pts` : d.actionsOnly ? 'Scores actions' : '—'}</Text>
          </Row>
          {d.actionsOnly ? <Text style={type.caption}>Points come from actions (power, stamina), not items the app tracks.</Text> : null}
          {d.lines.filter((l) => l.qty !== 0).slice(0, 5).map((l) => <Text key={l.item.id} style={type.caption}>{l.item.name}: {l.qty === null ? 'not entered' : `${formatQty(l.item, l.qty)} × ${l.perUnit.toLocaleString('en-US')} = ${(l.points ?? 0).toLocaleString('en-US')}`}{l.estimate ? ' (estimate)' : ''}</Text>)}
          {d.ratio !== null ? <View style={{ marginTop: 4 }}><ProgressBar ratio={d.ratio} color={d.ratio >= 1 ? palette.success : palette.cyan} /></View> : null}
          {d.missing ? <Text style={[type.caption, { color: palette.gold }]}>{d.missing.toLocaleString('en-US')} points short{d.cover ? ` · about ${coverText(d)}` : ''}</Text> : d.ratio === 1 ? <Text style={[type.caption, { color: palette.success }]}>Target reached with saved items</Text> : null}
          <Row style={{ flexWrap: 'wrap', marginTop: 4 }} gap={6}>
            <NumberField value={d.target ?? 0} onChange={(n) => setTarget(d.key, n)} width={130} suffix="pts" />
            <ChipRow>{d.phases.slice(-3).map((p) => <Chip key={p.phase} label={`P${p.phase} ${(p.points / 1000).toLocaleString('en-US')}K`} active={d.target === p.points} onPress={() => setTarget(d.key, p.points)} />)}</ChipRow>
          </Row>
          {d.target ? <Text style={[type.caption, { color: palette.textMuted }]}>Target: player entered</Text> : null}
        </Card>
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ Briefing */

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const bad = draft !== null && !isHHMM(draft);
  return (
    <View style={{ width: 110 }}>
      <Field label={label} value={draft ?? value} onChangeText={setDraft} placeholder="HH:MM" accessibilityLabel={label}
        onBlur={() => { if (draft !== null && isHHMM(draft)) onChange(draft); setDraft(null); }} style={bad ? { borderColor: palette.danger } : undefined} />
    </View>
  );
}

function BriefingTimes() {
  const [s, set] = useStrategy();
  const b = s.briefing;
  const pb = (p: Partial<typeof b>) => set({ briefing: { ...b, ...p } });
  return (
    <Card>
      <Text style={type.caption}>Your usual times, in this device's time zone (24-hour). The briefing changes through the day: morning, later check-ins, evening and before bed.</Text>
      <Row style={{ flexWrap: 'wrap', marginTop: space.xs }}>
        {[0, 1, 2, 3].map((i) => <TimeField key={i} label={`Login ${i + 1}`} value={b.logins[i] ?? ''} onChange={(v) => { const l = [...b.logins]; l[i] = v; pb({ logins: l.filter(isHHMM) }); }} />)}
      </Row>
      <Row style={{ flexWrap: 'wrap' }}>
        <TimeField label="Bedtime" value={b.bedtime} onChange={(v) => pb({ bedtime: v })} />
        <TimeField label="Briefing at" value={b.briefingAt} onChange={(v) => pb({ briefingAt: v })} />
      </Row>
      <Row style={{ justifyContent: 'space-between', marginTop: space.sm }}>
        <Text style={[type.body, { flex: 1 }]}>Quiet hours</Text>
        <Switch value={b.quiet.on} onValueChange={(on) => pb({ quiet: { ...b.quiet, on } })} accessibilityLabel="Quiet hours" />
      </Row>
      {b.quiet.on ? <Row style={{ flexWrap: 'wrap' }}><TimeField label="From" value={b.quiet.from} onChange={(v) => pb({ quiet: { ...b.quiet, from: v } })} /><TimeField label="To" value={b.quiet.to} onChange={(v) => pb({ quiet: { ...b.quiet, to: v } })} /></Row> : null}
    </Card>
  );
}

const NOTIFY_KEYS: NotifyKey[] = ['briefing', 'mode', 'upcoming', 'scoring', 'tomorrow', 'evening'];
function BriefingTab() {
  const [s, set] = useStrategy();
  const b = s.briefing;
  const web = Platform.OS === 'web';
  return (
    <View>
      <SectionHeader title="Times" />
      <BriefingTimes />
      <SectionHeader title="Notifications" subtitle={web ? 'Notifications work in the Android app. Your choices here are saved for when you use it.' : 'All off until you turn them on. Quiet hours and the daily limit apply.'} />
      <Card>
        {NOTIFY_KEYS.map((k) => (
          <Row key={k} style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
            <Text style={[type.body, { flex: 1 }]}>{NOTIFY_LABEL[k]}</Text>
            <Switch value={b.notify[k]} onValueChange={(on) => set({ briefing: { ...b, notify: { ...b.notify, [k]: on } } })} accessibilityLabel={NOTIFY_LABEL[k]} />
          </Row>
        ))}
        <Text style={[type.caption, { marginTop: space.xs }]}>Expiry warnings and targets reached show in your briefing on Home rather than as notifications.</Text>
        <View style={{ marginTop: space.sm, maxWidth: 220 }}><Stepper label="Most strategy notifications a day" value={b.maxPerDay} min={0} max={10} onChange={(n) => set({ briefing: { ...b, maxPerDay: n } })} /></View>
      </Card>
      <SectionHeader title="How long tasks take" subtitle="Used for “I only have N minutes”. Rough guesses until you change them." />
      <Card>
        {checklistTemplate.map((t) => (
          <Row key={t.id} style={{ justifyContent: 'space-between', paddingVertical: 2 }}>
            <Text style={[type.body, { flex: 1 }]} numberOfLines={2}>{t.label}</Text>
            <NumberField value={s.durations[t.id] ?? TASK_MINUTES[t.id] ?? 2} onChange={(n) => set({ durations: { ...s.durations, [t.id]: n } })} width={90} suffix="min" max={600} />
          </Row>
        ))}
      </Card>
    </View>
  );
}

/* ------------------------------------------------------------------ Rules */

function RulesTab() {
  const [s, set] = useStrategy();
  const rules = rulesFor(s);
  return (
    <View>
      <Text style={[type.caption, { marginTop: space.md }]}>Each rule is WHEN → IF → THEN. Rules only change the suggested mode, warnings and notifications; they never change your settings, and one rule can't set off another.</Text>
      {rules.map((r) => (
        <Card key={r.template} style={{ padding: space.sm }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.caption}><Text style={{ fontWeight: '700', color: palette.gold }}>WHEN </Text>{r.t.when}</Text>
              <Text style={type.caption}><Text style={{ fontWeight: '700', color: palette.cyan }}>IF </Text>{r.t.conditions}</Text>
              <Text style={type.caption}><Text style={{ fontWeight: '700', color: palette.success }}>THEN </Text>{r.t.actions}</Text>
              {r.t.needsNotify && !s.briefing.notify[r.t.needsNotify as NotifyKey] ? <Text style={[type.caption, { color: palette.textMuted }]}>Its notification is off (Briefing tab).</Text> : null}
            </View>
            <Switch value={r.on} onValueChange={(on) => set({ automations: toggleRule(s.automations, r.template, on) })} accessibilityLabel={`${r.t.when}: ${r.on ? 'on' : 'off'}`} />
          </Row>
        </Card>
      ))}
      <View style={{ height: 1, marginTop: space.md, backgroundColor: tint(palette.border, 1), borderRadius: radius.sm }} />
    </View>
  );
}
