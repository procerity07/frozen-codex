/** Showdown Helper: pick the quest you took and see how much of what finishes it, and track points and attempts. */
import { useState, type ReactNode } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Axe, Backpack, Castle, CircleQuestionMark, Coins, Diamond, FastForward, FlaskConical, Gem, HandHeart, HeartPulse, Hexagon, Microscope, Mountain, Package, Pyramid, Shield, ShoppingBasket, Sparkles, Store, Swords, Tent, TreePine, Truck, Wallet, Wheat, X, Zap, type LucideIcon } from 'lucide-react-native';
import { Split } from '@/components/layout/Split';
import { Button, Card, NumberField, ProgressBar, Row, SectionHeader, Segmented, Stat } from '@/components/ui';
import { fmtFull } from '@/lib/calculators';
import { useDesktop } from '@/lib/layout';
import { GUIDE_HREF } from '@/lib/library';
import { averageNeeded, clearHave, DEN_STAMINA, dropActive, endQuest, GROUP_ORDER, GUIDE, LEAGUES, MAX_OWN_POINTS, needOf, ownSize, phaseFor, QUESTS, readProgress, removeDone, setLeague, startOver, takeQuest, tripsLeft, valueProgress, type Progress, type Quest, type QuestSize } from '@/lib/showdown';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { palette, radius, space, type } from '@/theme';

const ICONS: Record<string, LucideIcon> = {
  arena: Swords, dens: Tent, help: HandHeart, market: Store, heal: HeartPulse, gear: Gem, rune: Hexagon, totem: Pyramid, holystone: Diamond, shards: Sparkles,
  troops: Shield, 'research-power': FlaskConical, 'building-power': Castle, research: Microscope, speedup: FastForward, stamina: Zap, ap: Axe, coins: Coins, diamonds: Wallet,
  'gather-food': Wheat, 'gather-wood': TreePine, 'gather-stone': Mountain, 'gather-iron': Hexagon, 'transport-food': Truck, 'transport-wood': Truck, 'transport-stone': Truck, 'transport-iron': Truck, 'transport-any': Truck,
  packs: ShoppingBasket, 'pack-diamonds': Package, mystery: CircleQuestionMark,
};
const showConfirm = (title: string, body: string, yes: string, ok: () => void) => {
  if (Platform.OS === 'web') { if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${body}`)) ok(); return; }
  Alert.alert(title, body, [{ text: 'Cancel', style: 'cancel' }, { text: yes, onPress: ok }]);
};
const questHref = (id: string) => `/tools/showdown?quest=${id}` as Href;
const hours = (h: number) => (h < 24 ? `${h} hours` : `${Math.floor(h / 24)} day${h >= 48 ? 's' : ''}${h % 24 ? ` ${h % 24} hours` : ''}`);
const isWorth = (q: Quest) => q.kind === 'values' && q.group === 'Materials and shards';
const sizeText = (q: Quest, s: QuestSize) => (q.kind === 'mystery' ? 'Mystery quest' : q.id === 'speedup' ? `${s.need} hours` : isWorth(q) ? `${fmtFull(s.need)} worth` : `${fmtFull(s.need)}${q.unit ? ` ${s.need === 1 ? (q.id === 'dens' ? 'rally' : q.unit) : q.unit}` : ''}`);
const amountText = (q: Quest, n: number) => (q.id === 'speedup' ? `${fmtFull(Math.round((n / 60) * 10) / 10)}h` : fmtFull(n));

function useShowdown() {
  const now = useNow(60_000);
  const saved = useAppStore((s) => s.savedCalcs.showdown);
  const have = useAppStore((s) => s.savedCalcs.showdownHave);
  const saveCalc = useAppStore((s) => s.saveCalc);
  const progress = readProgress(saved, now.getTime());
  // Read again when saving, so two quick taps never write over each other.
  const change = (f: (s: Record<string, number> | undefined) => Record<string, number>) => saveCalc('showdown', f(useAppStore.getState().savedCalcs.showdown));
  const setHave = (key: string, v: number) => saveCalc('showdownHave', { ...useAppStore.getState().savedCalcs.showdownHave, [key]: v });
  const finish = (ok: boolean, id: string) => { change((s) => endQuest(s, ok, Date.now())); saveCalc('showdownHave', clearHave(useAppStore.getState().savedCalcs.showdownHave, id)); };
  return { now, progress, have: have ?? {}, change, setHave, finish };
}

const leftText = (ms: number) => { const m = Math.ceil(ms / 60_000); const h = Math.floor(m / 60); return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : h ? `${h}h ${m % 60}m` : `${m}m`; };
const TimeLeft = ({ ends, now }: { ends?: number; now: Date }) => (ends === undefined ? <Text style={type.caption}>Check the time limit on the quest in-game.</Text>
  : <Text style={[type.caption, { color: ends > now.getTime() ? palette.textSecondary : palette.warning }]}>{ends > now.getTime() ? `About ${leftText(ends - now.getTime())} left` : 'The time limit has passed'}</Text>);

const GuideLink = () => (
  <Pressable onPress={() => router.push(GUIDE_HREF(GUIDE.id) as Href)} accessibilityRole="link" hitSlop={8}><Text style={[type.caption, { color: palette.cyan }]}>From the Alliance Showdown guides by {GUIDE.author}</Text></Pressable>
);

function Tile({ quest, active }: { quest: Quest; active: boolean }) {
  const Icon = ICONS[quest.id] ?? CircleQuestionMark;
  const desktop = useDesktop();
  const pts = quest.sizes.map((s) => s.pts); const lo = Math.min(...pts); const hi = Math.max(...pts);
  return (
    <Pressable onPress={() => router.push(questHref(quest.id))} accessibilityRole="button" accessibilityLabel={`${quest.name}, ${lo === hi ? lo : `${lo} to ${hi}`} points${active ? ', your quest now' : ''}`}
      style={({ pressed }) => ({ width: desktop ? '15.6%' : '31.3%', minHeight: 92, alignItems: 'center', gap: 5, paddingVertical: 10, paddingHorizontal: 4, borderRadius: radius.md, borderWidth: 1, borderColor: active ? palette.gold : palette.border, backgroundColor: active ? palette.goldDim : palette.surface, opacity: pressed ? 0.75 : 1 })}>
      <Icon size={22} color={active ? palette.gold : palette.cyan} />
      <Text style={[type.caption, { color: palette.text, fontWeight: '600', textAlign: 'center' }]}>{quest.short}</Text>
      <Text style={[type.caption, { fontSize: 11, textAlign: 'center' }]}>{lo === hi ? lo : `${lo}–${hi}`} pts</Text>
    </Pressable>
  );
}

function PointsCard({ p, onLeague }: { p: Progress; onLeague: (i: number) => void }) {
  const league = LEAGUES[p.league]!;
  const { phase, next } = phaseFor(p.points, p.league);
  const avg = averageNeeded(p.points, p.done.length, p.league);
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <Stat label="Your points" value={fmtFull(p.points)} color={palette.gold} />
        <Stat label="Quests used" value={`${p.done.length + (p.active ? 1 : 0)} of ${league.quests}`} align="right" />
      </Row>
      <View style={{ marginTop: space.md, marginBottom: space.sm }}><ProgressBar ratio={next ? p.points / next.need : 1} /></View>
      <Text style={type.bodySecondary}>{next ? `${next.left} more point${next.left === 1 ? '' : 's'} and you qualify for phase ${next.phase}.` : `You have enough points for every phase in ${league.name}.`}{phase && next ? ` You already have enough for phase ${phase}.` : ''}</Text>
      {avg ? <Text style={[type.bodySecondary, { marginTop: 4 }]}>For phase {avg.phase}, the top one in {league.name}, average {avg.average} points on your {avg.left === 1 ? 'last quest' : `${avg.left} quests left`}.</Text> : null}
      <Text style={[type.caption, { marginTop: 4 }]}>Your alliance has to unlock each phase too.</Text>
      <View style={{ marginTop: space.md }}><Segmented options={LEAGUES.map((l) => l.name)} value={league.name} onChange={(v) => onLeague(LEAGUES.findIndex((l) => l.name === v))} /></View>
    </Card>
  );
}

export function ShowdownHome() {
  const { now, progress: p, change } = useShowdown();
  const reset = () => showConfirm('Start over?', 'This clears your Showdown points and quests here. Your league stays.', 'Start over', () => change(startOver));
  return (
    <View>
      <Text style={[type.bodySecondary, { marginVertical: space.sm }]}>Pick the quest you took and see how much you need to finish it.</Text>
      <Split left={<PointsCard p={p} onLeague={(i) => change((s) => setLeague(s, i, Date.now()))} />} right={<>
        {p.active ? (
          <Pressable onPress={() => router.push(questHref(p.active!.quest.id))} accessibilityRole="button" accessibilityLabel={`Open your quest, ${p.active.quest.name}`}>
            <Card accent={palette.gold}>
              <Text style={[type.caption, { color: palette.gold, fontWeight: '700' }]}>Your quest now</Text>
              <Text style={type.heading}>{p.active.quest.name}</Text>
              <Text style={type.bodySecondary}>{sizeText(p.active.quest, p.active.size)} · {p.active.size.pts} points</Text>
              <TimeLeft ends={p.active.ends} now={now} />
              <Text style={[type.body, { color: palette.cyan, marginTop: space.sm }]}>See what you still need</Text>
            </Card>
          </Pressable>
        ) : null}
        {p.done.length ? (
          <Card>
            {p.done.map((d) => (
              <Row key={d.slot} style={{ alignItems: 'center', minHeight: 36 }}>
                <Text style={[type.body, { flex: 1 }]}>{d.quest?.name ?? 'Quest'}</Text>
                <Text style={[type.number, { color: d.ok ? palette.success : palette.textMuted }]}>{d.ok ? `+${d.pts}` : 'Not finished'}</Text>
                <Pressable onPress={() => change((s) => removeDone(s, d.slot, Date.now()))} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove ${d.quest?.name ?? 'quest'}`} style={{ padding: 6 }}><X size={16} color={palette.textMuted} /></Pressable>
              </Row>
            ))}
            <Pressable onPress={reset} hitSlop={8} accessibilityRole="button" style={{ marginTop: space.sm }}><Text style={[type.caption, { color: palette.cyan }]}>Start over</Text></Pressable>
          </Card>
        ) : null}
      </>} />
      {GROUP_ORDER.map((g) => (
        <View key={g}>
          <SectionHeader title={g} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {QUESTS.filter((q) => q.group === g).map((q) => <Tile key={q.id} quest={q} active={p.active?.quest.id === q.id} />)}
          </View>
        </View>
      ))}
      <Text style={[type.caption, { marginTop: space.lg }]}>Quests and points are from the community wiki. The same quest can appear with different points, so go by your card in-game.</Text>
      <View style={{ marginTop: space.sm }}><GuideLink /></View>
    </View>
  );
}

const Box = ({ label, sub, children }: { label: string; sub: string; children: ReactNode }) => (
  <Row style={{ alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: palette.border }}>
    <View style={{ flex: 1, minWidth: 0 }}><Text style={[type.body, { fontWeight: '600' }]}>{label}</Text><Text style={type.caption}>{sub}</Text></View>
    <View style={{ width: 118 }}>{children}</View>
  </Row>
);

function Summary({ quest, size, total, left }: { quest: Quest; size: QuestSize; total: number; left: number }) {
  const need = needOf(quest, size.need);
  return (
    <Card accent={left ? palette.warning : palette.success}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Stat label={quest.kind === 'values' ? 'Adds up to' : 'Done so far'} value={amountText(quest, total)} />
        <Stat label={left ? 'Still needed' : 'Ready'} value={left ? amountText(quest, left) : 'Enough'} color={left ? palette.warning : palette.success} align="right" />
      </Row>
      <View style={{ marginTop: space.md, marginBottom: space.xs }}><ProgressBar ratio={total / need} color={left ? palette.cyan : palette.success} /></View>
      <Text style={type.caption}>The quest needs {amountText(quest, need)}{isWorth(quest) ? ` worth of ${quest.id === 'shards' ? 'shards' : 'materials'}` : ''}{quest.unit ? ` ${quest.unit}` : ''}.</Text>
    </Card>
  );
}

function Work({ quest, size, have, setHave }: { quest: Quest; size: QuestSize; have: Record<string, number>; setHave: (key: string, v: number) => void }) {
  const [more, setMore] = useState(false);
  const get = (k: string) => have[`${quest.id}.${k}`];
  const field = (k: string, name: string) => <NumberField name={name} value={get(k)} onChange={(v) => setHave(`${quest.id}.${k}`, v)} />;
  if (quest.kind === 'mystery') return null;

  if (quest.kind === 'values') {
    const r = valueProgress(quest, size.need, get);
    const items = quest.items ?? [];
    const shown = items.filter((i, n) => more || n < (quest.first ?? 99) || get(i.key));
    const each = (v: number) => (quest.id === 'speedup' ? '' : `Worth ${fmtFull(v)} each`);
    return (
      <Split left={<>
        <SectionHeader title={quest.ask} subtitle={quest.hint} />
        <Card>
          {shown.map((i) => <Box key={i.key} label={i.label} sub={quest.id === 'speedup' ? `${amountText(quest, (get(i.key) ?? 0) * i.value)} in total` : quest.id === 'troops' ? `${i.value} power each` : each(i.value)}>{field(i.key, i.label)}</Box>)}
          {items.length > (quest.first ?? 99) ? <Pressable onPress={() => setMore(!more)} hitSlop={8} accessibilityRole="button" style={{ paddingTop: space.md }}><Text style={[type.body, { color: palette.cyan }]}>{more ? 'Show fewer' : quest.id === 'troops' ? 'Show lower tiers' : 'Show more items'}</Text></Pressable> : null}
        </Card>
      </>} right={<>
        <SectionHeader title="What you still need" />
        <Summary quest={quest} size={size} total={r.total} left={r.left} />
        {r.left ? (
          <Card>
            <Text style={[type.heading, { marginBottom: space.xs }]}>To finish, get one of these</Text>
            {r.finish.filter((i) => shown.some((x) => x.key === i.key)).map((i, n) => (
              <Row key={i.key} style={{ justifyContent: 'space-between', paddingVertical: 5 }}><Text style={[type.body, { flex: 1 }]}>{n ? <Text style={{ color: palette.textMuted }}>or  </Text> : null}{i.label}</Text><Text style={[type.number, { color: palette.gold }]}>{fmtFull(i.count)}</Text></Row>
            ))}
            <Text style={[type.caption, { marginTop: 4 }]}>Or a mix. Add them above and this updates.</Text>
          </Card>
        ) : null}
      </>} />
    );
  }

  const done = get('done') ?? 0;
  const left = Math.max(0, size.need - done);
  const trips = quest.kind === 'trips' ? tripsLeft(left, get('load')) : undefined;
  const stamina = get('stamina') ?? 0;
  return (
    <Split left={<>
      <SectionHeader title="Your numbers" />
      <Card>
        <Box label={quest.ask} sub={quest.unit ?? 'As shown in-game'}>{field('done', quest.ask)}</Box>
        {quest.kind === 'trips' ? <Box label={quest.group === 'Transport' ? 'One transport carries' : 'One march brings back'} sub="To work out how many trips">{field('load', 'Amount per trip')}</Box> : null}
        {quest.kind === 'dens' ? <Box label="Stamina you have" sub="Optional">{field('stamina', 'Stamina you have')}</Box> : null}
      </Card>
    </>} right={<>
      <SectionHeader title="What you still need" />
      <Summary quest={quest} size={size} total={done} left={left} />
      {trips ? <Card><Row style={{ justifyContent: 'space-between' }}><Text style={type.body}>{quest.group === 'Transport' ? 'Transports to send' : 'Marches to bring back'}</Text><Text style={[type.number, { color: palette.gold }]}>{fmtFull(trips)}</Text></Row></Card> : null}
      {quest.kind === 'dens' && left ? (
        <Card>
          <Text style={type.heading}>Stamina for {left} {left === 1 ? 'rally' : 'rallies'}</Text>
          {DEN_STAMINA.map((d) => {
            const cost = d.cost * left; const short = cost - stamina;
            return (
              <Row key={d.levels} style={{ justifyContent: 'space-between', alignItems: 'center', paddingVertical: 5 }}>
                <View style={{ flex: 1 }}><Text style={type.body}>Den Lv. {d.levels}</Text><Text style={type.caption}>{d.cost} each{stamina ? (short > 0 ? ` · ${fmtFull(short)} short` : ' · you have enough') : ''}</Text></View>
                <Text style={[type.number, { color: stamina && short <= 0 ? palette.success : palette.gold }]}>{fmtFull(cost)}</Text>
              </Row>
            );
          })}
          <Text style={[type.caption, { marginTop: 4 }]}>Without Fiona, whose skill lowers the cost.</Text>
        </Card>
      ) : null}
    </>} />
  );
}

export function ShowdownQuest({ quest }: { quest: Quest }) {
  const { now, progress: p, have, change, setHave, finish } = useShowdown();
  const mine = p.active?.quest.id === quest.id ? p.active : undefined;
  const [picked, setPicked] = useState<QuestSize | undefined>(quest.sizes.length === 1 ? quest.sizes[0] : undefined);
  const [own, setOwn] = useState<{ need?: number; pts?: number } | undefined>();
  const typed = own ? ownSize(quest, own.need, own.pts) : undefined;
  const size = mine?.size ?? (own ? typed : picked);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/tools/showdown' as Href));
  const personalNote = size?.personal ? 'This is a personal (star) quest. You can accept 5 of these a day.' : '';
  return (
    <View>
      {mine ? (
        <Card accent={palette.gold}>
          <Text style={[type.caption, { color: palette.gold, fontWeight: '700' }]}>Your quest now</Text>
          <Text style={type.heading}>{sizeText(quest, mine.size)} · {mine.size.pts} points</Text>
          <TimeLeft ends={mine.ends} now={now} />
        </Card>
      ) : (
        <>
          <SectionHeader title="How much does it ask for?" subtitle="Match the amount and points on your quest card" />
          <View style={{ gap: space.sm }}>
            {quest.sizes.map((s) => {
              const on = !own && size === s;
              return (
                <Pressable key={`${s.need}-${s.pts}`} onPress={() => { setOwn(undefined); setPicked(s); }} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${sizeText(quest, s)}, ${s.pts} points`}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: on ? palette.gold : palette.border, backgroundColor: on ? palette.goldDim : palette.surface, opacity: pressed ? 0.8 : 1 })}>
                  <View style={{ flex: 1 }}>
                    <Text style={[type.body, { fontWeight: '700' }]}>{sizeText(quest, s)}</Text>
                    {s.personal || s.hours ? <Text style={type.caption}>{[s.personal ? 'Personal quest' : '', s.guide ? 'From a player guide, not confirmed in-game' : '', s.hours ? `${hours(s.hours)} to finish${s.sister ? '*' : ''}` : '', s.sisterQuest ? 'Seen in Puzzles & Survival, not confirmed here' : ''].filter(Boolean).join(' · ')}</Text> : null}
                  </View>
                  <Text style={[type.number, { color: palette.gold, fontSize: 18 }]}>{s.pts} pts</Text>
                </Pressable>
              );
            })}
            {quest.kind === 'mystery' ? null : own ? (
              <Card accent={palette.gold}>
                <Text style={type.heading}>From your card</Text>
                <Box label="Amount it asks for" sub={quest.id === 'speedup' ? 'In hours' : quest.unit ?? 'As shown in-game'}><NumberField name="Amount it asks for" value={own.need} max={1e9} onChange={(need) => setOwn({ ...own, need })} /></Box>
                <Box label="Points it gives" sub="For example 210 or 240"><NumberField name="Points it gives" value={own.pts} max={MAX_OWN_POINTS} onChange={(pts) => setOwn({ ...own, pts })} /></Box>
              </Card>
            ) : (
              <Button variant="secondary" label="My card shows something else" onPress={() => { setPicked(undefined); setOwn({}); }} />
            )}
          </View>
          {quest.kind !== 'mystery' ? <Text style={[type.caption, { marginTop: space.sm }]}>{quest.sizes.some((s) => s.sister) ? '* From Puzzles & Survival, which has the same quest. ' : ''}{quest.sizes.some((s) => !s.hours) ? "Where no time limit is shown, it isn't recorded yet. " : ''}Check the time on your card in-game.</Text> : null}
        </>
      )}

      {size ? <Work quest={quest} size={size} have={have} setHave={setHave} /> : null}
      {quest.tips?.length ? (
        <>
          <SectionHeader title="Good to know" />
          <Card>
            {quest.tips.map((t) => <Text key={t} style={[type.body, { marginBottom: space.sm }]}>{t}</Text>)}
            <GuideLink />
          </Card>
        </>
      ) : null}
      {quest.note || personalNote ? <Text style={[type.caption, { marginTop: space.md }]}>{[personalNote, quest.note].filter(Boolean).join(' ')}</Text> : null}

      {size ? (
        <View style={{ marginTop: space.lg, gap: space.sm }}>
          {mine ? (
            <>
              <Button label={`Finished, add ${size.pts} points`} onPress={() => { finish(true, quest.id); back(); }} />
              <Button variant="secondary" label="Didn't finish it" onPress={() => showConfirm("Didn't finish it?", 'A cancelled or expired quest still uses up one of your attempts.', 'Mark as not finished', () => { finish(false, quest.id); back(); })} />
              <Button variant="ghost" label="I marked this by mistake" onPress={() => change((s) => dropActive(s, Date.now()))} />
            </>
          ) : p.active ? (
            <Card>
              <Text style={type.body}>You can only do one quest at a time. You're on {p.active.quest.name}.</Text>
              <View style={{ marginTop: space.sm }}><Button compact variant="secondary" label="Open that quest" onPress={() => router.push(questHref(p.active!.quest.id))} /></View>
            </Card>
          ) : (
            <>
              <Button label="I took this one" onPress={() => change((s) => takeQuest(s, quest, size, Date.now()))} />
              <Text style={[type.caption, { textAlign: 'center' }]}>{quest.kind === 'values' && quest.group === 'Materials and shards' ? 'Accept it in-game before you open or claim anything. ' : 'Accept it in-game before you start. '}A cancelled or expired quest still uses up an attempt.</Text>
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}
