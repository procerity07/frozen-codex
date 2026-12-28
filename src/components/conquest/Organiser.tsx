import { useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Platform, Pressable, Share, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { Copy, RefreshCw, Share2, Trash, UserPlus, Wand2 } from 'lucide-react-native';
import { Badge, BottomSheet, Button, Card, Chip, ChipRow, Row, Segmented, haptic, hapticSuccess } from '@/components/ui';
import { showMessage } from '@/components/ui/showMessage';
import { palette, radius, space, type } from '@/theme';
import {
  BUILDINGS, MAX_PER_BUILDING, absentKey, autoSort, buildingName, computeClosesAt, currentShift, fmtTroops, gaps, mailParts, bulletinParts, movePerson, refreshPeople, shiftTimes, spotOf, suggestStandIn,
  type BuildingId, type Entry, type Live, type Plan, type Signup, type Spot,
} from '@/lib/conquest';
import { ApiError, conquestApi, eventLink, leaderLink, useConquest, type EventView } from '@/services/conquestApi';
import { EventSettingsForm } from './EventSettingsForm';
import { PlanBoard } from './PlanBoard';
import { SignupForm } from './SignupForm';

const TABS = ['Sign-ups', 'Plan', 'Battle day', 'Event'] as const;
type Tab = (typeof TABS)[number];

const confirm = (title: string, msg: string, yes: () => void) => {
  if (Platform.OS === 'web') { if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${msg}`)) yes(); return; }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Alert } = require('react-native') as typeof import('react-native');
  Alert.alert(title, msg, [{ text: 'Cancel', style: 'cancel' }, { text: 'OK', style: 'destructive', onPress: yes }]);
};
const copy = async (t: string, what: string) => { await Clipboard.setStringAsync(t); hapticSuccess(); showMessage('Copied', `${what} copied. Paste it in alliance chat, mail or Discord.`); };

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card style={{ flexGrow: 1, flexBasis: 150, gap: 2 }}>
      <Text style={type.caption}>{label}</Text>
      <Text style={type.numberLarge}>{value}</Text>
      {sub ? <Text style={type.caption}>{sub}</Text> : null}
    </Card>
  );
}

export function Organiser({ id, leaderKey, view, reload, setView }: { id: string; leaderKey: string; view: EventView; reload: () => Promise<void>; setView: (v: EventView) => void }) {
  const [tab, setTab] = useState<Tab>(view.pub ? 'Battle day' : view.draft ? 'Plan' : 'Sign-ups');
  const [busy, setBusy] = useState(false);
  const s = view.settings;
  const entries = useMemo(() => view.signups ?? [], [view.signups]);
  // Unsaved plan moves live here, so looking at another tab doesn't lose them.
  const [edit, setEdit] = useState<PlanEdit | null>(null);
  const settingsBase = useRef(JSON.stringify(s));

  /** Saves on top of the version we hold; on a clash, reloads and says so. */
  const save = async (patch: Parameters<typeof conquestApi.save>[3], done?: string) => {
    setBusy(true);
    try {
      const r = await conquestApi.save(id, leaderKey, view.rev, patch);
      setView({ ...view, ...patch, rev: r.rev } as EventView);
      if (done) { hapticSuccess(); showMessage('Saved', done); }
      return true;
    } catch (e) {
      showMessage("Couldn't save", (e as Error).message);
      if (e instanceof ApiError && e.status === 409) await reload().catch(() => undefined);
      return false;
    } finally { setBusy(false); }
  };

  return (
    <View style={{ gap: space.lg }}>
      <Segmented options={TABS} value={tab} onChange={(t) => { haptic(); if (t !== tab) settingsBase.current = JSON.stringify(s); setTab(t); }} />
      {tab === 'Sign-ups' ? <SignupsTab id={id} leaderKey={leaderKey} view={view} entries={entries} reload={reload} goPlan={() => setTab('Plan')} /> : null}
      {tab === 'Plan' ? <PlanTab view={view} entries={entries} busy={busy} save={save} id={id} edit={edit} setEdit={setEdit} /> : null}
      {tab === 'Battle day' ? <BattleTab view={view} busy={busy} save={save} setEdit={setEdit} /> : null}
      {tab === 'Event' ? (
        <View style={{ gap: space.md }}>
          <Links id={id} leaderKey={leaderKey} />
          <SignupsOpen view={view} busy={busy} save={save} onSaved={(n) => { if (settingsBase.current === JSON.stringify(s)) settingsBase.current = JSON.stringify(n); }} />
          <EventSettingsForm initial={s} submitLabel="Save changes" busy={busy} onSubmit={(settings) => {
            const go = async () => { if (await save({ settings }, 'Event updated.')) settingsBase.current = JSON.stringify(settings); };
            // The screen refreshes by itself, but this form keeps what was typed: never replace another leader's change unasked.
            if (JSON.stringify(s) !== settingsBase.current) confirm('Settings changed by another leader', 'Someone else saved new event settings while you had this open. Save yours over theirs?', () => { void go(); });
            else void go();
          }} />
          <Card style={{ gap: space.sm }}>
            <Text style={type.heading}>Delete this event</Text>
            <Text style={type.bodySecondary}>Removes the event, every sign-up and the plan for everyone. This can't be undone.</Text>
            <Button icon={Trash} variant="secondary" label="Delete event" onPress={() => confirm('Delete this event?', 'Every sign-up and the plan will be removed for everyone.', async () => {
              try { await conquestApi.remove(id, leaderKey); useConquest.getState().forget(id); router.replace('/cl'); } catch (e) { showMessage("Couldn't delete", (e as Error).message); }
            })} />
          </Card>
        </View>
      ) : null}
    </View>
  );
}

/** Closes sign-ups now, or opens them again, whatever closing time was chosen. */
function SignupsOpen({ view, busy, save, onSaved }: { view: EventView; busy: boolean; save: (p: Parameters<typeof conquestApi.save>[3], done?: string) => Promise<boolean>; onSaved: (s: EventView['settings']) => void }) {
  const s = view.settings;
  const closed = s.closesAt !== null && s.closesAt <= Date.now();
  const set = async (closesAt: number | null, done: string) => { const settings = { ...s, closesAt }; if (await save({ settings }, done)) onSaved(settings); };
  return (
    <Card style={{ gap: space.sm }}>
      <Text style={type.heading}>{closed ? 'Sign-ups are closed' : 'Sign-ups are open'}</Text>
      <Text style={type.bodySecondary}>{closed ? 'Members can\'t sign up or change their answers. Leaders can still add people.' : 'Close them early if you have everyone you need. You can open them again.'}</Text>
      {closed
        ? <Button variant="secondary" label="Open sign-ups again" disabled={busy} onPress={() => { const t = computeClosesAt(s); void set(t !== null && t > Date.now() ? t : null, 'Sign-ups are open again.'); }} />
        : <Button variant="secondary" label="Close sign-ups now" disabled={busy} onPress={() => confirm('Close sign-ups now?', 'Members can no longer sign up or change their answers.', () => { void set(Date.now(), 'Sign-ups are closed.'); })} />}
    </Card>
  );
}

function Links({ id, leaderKey }: { id: string; leaderKey: string }) {
  return (
    <Card style={{ gap: space.md }}>
      <Text style={type.heading}>Your links</Text>
      {[
        ['Sign-up and plan', 'Everyone', 'Members sign up here. Once you publish, the same link shows the plan.', eventLink(id)],
        ['Leader', 'Leaders only', 'Anyone with this link can see sign-ups and change the plan. Keep it to leaders. Save it somewhere safe too: without it, only this device can run the event, and backups don\'t include it.', leaderLink(id, leaderKey)],
      ].map(([title, who, text, url]) => (
        <View key={title} style={{ gap: 6 }}>
          <Row style={{ justifyContent: 'space-between' }}><Text style={[type.body, { fontWeight: '700' }]}>{title}</Text><Badge label={who!.toUpperCase()} /></Row>
          <Text style={type.caption}>{text}</Text>
          <Row>
            <Text selectable numberOfLines={1} style={[type.caption, { flex: 1, padding: space.sm, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.border, color: palette.text }]}>{url}</Text>
            <Button compact icon={Copy} variant="secondary" label="Copy" onPress={() => { void copy(url!, `${title} link`); }} />
            {Platform.OS !== 'web' ? <Button compact icon={Share2} variant="secondary" label="Share" onPress={() => { Share.share({ message: url! }).catch(() => undefined); }} /> : null}
          </Row>
        </View>
      ))}
    </Card>
  );
}

// ---------- Sign-ups ----------

type Filter = 'all' | 'cap' | 's1' | 's2' | 'notready';
function SignupsTab({ id, leaderKey, view, entries, reload, goPlan }: { id: string; leaderKey: string; view: EventView; entries: Entry[]; reload: () => Promise<void>; goPlan: () => void }) {
  const s = view.settings;
  const [filter, setFilter] = useState<Filter>('all');
  const [adding, setAdding] = useState<Entry | 'new' | null>(null);
  /** Kept until the sign-up is confirmed, so trying again after a lost connection doesn't add the person twice. */
  const newToken = useRef('');
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [shown, setShown] = useState(50);
  const capsIn = (i: 0 | 1) => entries.filter((e) => e.shifts[i] && e.captain && e.rally > 0).length;
  const types = (t: string) => entries.filter((e) => e.troop === t).length;
  const list = entries.filter((e) => filter === 'all' || (filter === 'cap' && e.captain) || (filter === 's1' && e.shifts[0]) || (filter === 's2' && e.shifts[1]) || (filter === 'notready' && !(e.ready[0] && e.ready[1])))
    .sort((a, b) => Number(b.captain) - Number(a.captain) || b.tier - a.tier || b.march - a.march);
  const warn = gaps(entries, s);
  const closes = s.closesAt;
  const left = closes ? closes - Date.now() : null;
  const leftText = left === null ? 'Open' : left <= 0 ? 'Closed' : left > 86_400_000 ? `${Math.floor(left / 86_400_000)}d ${Math.floor((left % 86_400_000) / 3_600_000)}h` : `${Math.floor(left / 3_600_000)}h ${Math.floor((left % 3_600_000) / 60_000)}m`;

  const addOrEdit = async (data: Signup) => {
    setBusy(true);
    try {
      if (adding && adding !== 'new') await conquestApi.editSignup(id, leaderKey, adding.id, data);
      else { newToken.current ||= conquestApi.newToken(); await conquestApi.signup(id, newToken.current, data, leaderKey); newToken.current = ''; }
      setAdding(null); hapticSuccess();
      await reload().catch(() => showMessage('Saved', "But the list couldn't be refreshed. It updates by itself within a minute, or tap Check for new sign-ups."));
    } catch (e) { showMessage("Couldn't save", (e as Error).message); } finally { setBusy(false); }
  };
  const drop = (e: Entry) => confirm(`Remove ${e.name}?`, 'Their sign-up is deleted. They can sign up again while sign-ups are open.', async () => {
    try { await conquestApi.dropSignup(id, leaderKey, e.id); await reload().catch(() => showMessage('Removed', "But the list couldn't be refreshed. It updates by itself within a minute.")); } catch (err) { showMessage("Couldn't remove", (err as Error).message); }
  });

  return (
    <View style={{ gap: space.md }}>
      <Row style={{ flexWrap: 'wrap' }}>
        <Tile label="Signed up" value={String(entries.length)} sub={`Sign-ups close: ${leftText}`} />
        <Tile label="Shift 1" value={String(entries.filter((e) => e.shifts[0]).length)} sub={`${capsIn(0)} captains`} />
        <Tile label="Shift 2" value={String(entries.filter((e) => e.shifts[1]).length)} sub={`${capsIn(1)} captains`} />
        <Tile label="Both shifts" value={String(entries.filter((e) => e.shifts[0] && e.shifts[1]).length)} sub="hold all 6 hours" />
        <Tile label="Troop types" value={`${types('Infantry')} · ${types('Cavalry')} · ${types('Archer')}`} sub="Infantry · Cavalry · Archer" />
      </Row>
      {warn.length ? (
        <Card accent={palette.warning} style={{ gap: space.xs, backgroundColor: palette.goldDim }}>
          <Text style={[type.body, { fontWeight: '700', color: palette.gold }]}>Gaps to fill before the deadline</Text>
          {warn.map((w) => <Text key={w} style={type.body}>{`•  ${w}`}</Text>)}
        </Card>
      ) : null}
      <Row style={{ flexWrap: 'wrap' }}>
        <Button icon={Wand2} variant="gold" label={view.draft ? 'Open the plan' : 'Auto-sort into a plan'} onPress={goPlan} />
        <Button icon={UserPlus} variant="secondary" label="Add someone" onPress={() => { newToken.current = ''; setAdding('new'); }} />
        <Button icon={RefreshCw} variant="secondary" label={refreshing ? 'Checking…' : 'Check for new sign-ups'} onPress={async () => { setRefreshing(true); await reload().catch(() => undefined); setRefreshing(false); }} />
      </Row>
      <ChipRow>
        {([['all', `Everyone · ${entries.length}`], ['cap', `Captains · ${entries.filter((e) => e.captain).length}`], ['s1', 'Shift 1'], ['s2', 'Shift 2'], ['notready', `Not ready · ${entries.filter((e) => !(e.ready[0] && e.ready[1])).length}`]] as [Filter, string][])
          .map(([f, label]) => <Chip key={f} label={label} active={filter === f} onPress={() => setFilter(f)} color={palette.gold} />)}
      </ChipRow>
      {list.length ? list.slice(0, shown).map((e) => (
        <Card key={e.id} style={{ gap: 4 }}>
          <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Text style={[type.body, { fontWeight: '700' }]}>{`${e.name}${e.tag ? ` [${e.tag}]` : ''}`}</Text>
            {e.captain ? <Badge label={`CAPTAIN · RALLY ${fmtTroops(e.rally).toUpperCase()}`} color={palette.gold} /> : null}
          </Row>
          <Text style={type.bodySecondary}>{`T${e.tier} ${e.troop} · march ${fmtTroops(e.march)}${e.alt && e.altMarch ? ` · also ${e.alt} ${fmtTroops(e.altMarch)}` : ''} · ${e.captain ? `Monster Den ${e.den || '–'} · ` : ''}${e.shifts[0] && e.shifts[1] ? 'Both shifts' : e.shifts[0] ? 'Shift 1' : 'Shift 2'}`}</Text>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={[type.caption, { color: e.ready[0] && e.ready[1] ? palette.success : palette.warning }]}>{`Ready check ${Number(e.ready[0]) + Number(e.ready[1])} of 2`}</Text>
            <Row>
              <Pressable onPress={() => setAdding(e)} accessibilityRole="button" accessibilityLabel={`Edit ${e.name}`} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm }}><Text style={[type.body, { color: palette.cyan }]}>Edit</Text></Pressable>
              <Pressable onPress={() => drop(e)} accessibilityRole="button" accessibilityLabel={`Remove ${e.name}`} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm }}><Text style={[type.body, { color: palette.danger }]}>Remove</Text></Pressable>
            </Row>
          </Row>
        </Card>
      )) : <Card><Text style={type.bodySecondary}>{entries.length ? 'Nobody matches this filter.' : 'No sign-ups yet. Share the sign-up link from the Event tab.'}</Text></Card>}
      {list.length > shown ? <Button variant="secondary" label={`Show all ${list.length}`} onPress={() => setShown(list.length)} /> : null}
      <BottomSheet visible={!!adding} onClose={() => setAdding(null)} title={adding === 'new' ? 'Add someone' : 'Edit sign-up'} subtitle="For members who can't use the link themselves. Leaders can add people after sign-ups close.">
        {adding ? <SignupForm settings={s} initial={adding === 'new' ? null : adding} submitLabel={adding === 'new' ? 'Add to sign-ups' : 'Save'} busy={busy} onSubmit={(d) => { void addOrEdit(d); }} /> : null}
      </BottomSheet>
    </View>
  );
}

// ---------- Plan ----------

/** Plan moves not saved yet, and the saved draft they started from (to notice another leader's save). */
interface PlanEdit { plan: Plan; base: string }

function PlanTab({ id, view, entries, busy, save, edit, setEdit }: { id: string; edit: PlanEdit | null; setEdit: Dispatch<SetStateAction<PlanEdit | null>>; view: EventView; entries: Entry[]; busy: boolean; save: (p: Parameters<typeof conquestApi.save>[3], done?: string) => Promise<boolean> }) {
  const s = view.settings;
  const saved = edit?.plan ?? view.draft;
  const plan = useMemo(() => (saved ? refreshPeople(saved, entries, s.capCounts) : null), [saved, entries, s.capCounts]);
  const dirty = !!edit;
  const change = (p: Plan) => setEdit({ plan: p, base: edit?.base ?? JSON.stringify(view.draft ?? null) });
  /** After a save: moves made while it was sending stay, as changes on top of what was saved. */
  const saveDone = (sent: Plan) => setEdit((e) => (!e || e === edit ? null : { ...e, base: JSON.stringify(sent) }));
  /** Runs `go` now, or after asking when another leader saved a plan since these moves were started. */
  const overwriteOk = (go: () => void) => {
    if (edit && JSON.stringify(view.draft ?? null) !== edit.base) confirm('Plan changed by another leader', 'Someone else saved the plan while you were changing it. Save yours over theirs?', go);
    else go();
  };
  const [pick, setPick] = useState<{ shift: 0 | 1; id: string } | null>(null);

  const sort = () => {
    const go = () => { change(autoSort(entries, s)); hapticSuccess(); };
    if (plan) confirm('Auto-sort again?', 'This replaces the current plan, including moves made by hand.', go); else go();
  };
  if (!entries.length) return <Card><Text style={type.bodySecondary}>Nobody has signed up yet. Once people sign up, auto-sort builds the plan here.</Text></Card>;
  if (!plan) {
    return (
      <Card style={{ gap: space.md }}>
        <Text style={type.heading}>Build the plan</Text>
        <Text style={type.bodySecondary}>{`Auto-sort picks captains, fills each building with their troop type up to the rally size, and puts everyone else in reserves. You can move anyone afterwards. ${entries.length} sign-ups.`}</Text>
        <Button icon={Wand2} variant="gold" label="Auto-sort" onPress={sort} />
      </Card>
    );
  }
  const person = pick ? plan.people[pick.id] : undefined;
  const at = pick ? spotOf(plan.shifts[pick.shift], pick.id) : null;
  const move = (to: Spot) => { if (!pick) return; change(movePerson(plan, pick.shift, pick.id, to, s.capCounts)); setPick(null); haptic(); };
  const published = !!view.pub;
  // Someone renamed, or with a new troop type or march size, also needs publishing again.
  const shown = (p?: Plan['people'][string]) => JSON.stringify(p ? [p.name, p.tag, p.troop, p.tier, p.march, p.rally, p.alt ?? null, p.altMarch ?? null] : null);
  const changedSincePub = published && (JSON.stringify(view.pub?.shifts) !== JSON.stringify(plan.shifts) || Object.keys(plan.people).some((k) => shown(plan.people[k]) !== shown(view.pub?.people[k])));
  // "Not here" belongs to the captain it was set for: a new captain starts as here.
  const captains = (p: Plan | null) => new Map(([0, 1] as const).flatMap((i) => (p?.shifts[i].buildings ?? []).map((b) => [absentKey(i, b.id as BuildingId), b.captain] as const)));
  const was = captains(view.pub), now = captains(plan);
  const absent = (view.live?.absent ?? []).filter((k) => was.get(k) === now.get(k));

  return (
    <View style={{ gap: space.md }}>
      <Card style={{ gap: space.sm }}>
        <Text style={type.bodySecondary}>{published ? (changedSincePub || dirty ? 'Published, with changes not yet published.' : 'Published. Members see this plan on the sign-up link.') : 'Not published yet. Members only see the plan once you publish it.'}</Text>
        <Text style={type.caption}>Tap anyone to move them, make them captain or send them to reserves.</Text>
        <Row style={{ flexWrap: 'wrap' }}>
          <Button variant="gold" label={busy ? 'Saving…' : published ? 'Publish changes' : 'Publish plan'} disabled={busy} onPress={() => {
            const go = async () => { if (await save({ draft: plan, pub: plan, ...(view.live && absent.length !== view.live.absent.length ? { live: { ...view.live, absent, at: Date.now() } } : {}) }, 'The plan is published. Members see it on the sign-up link.')) saveDone(plan); };
            const empty = ([0, 1] as const).flatMap((i) => plan.shifts[i].buildings.filter((b) => !b.captain && (b.id === 'hall' || b.members.length)).map((b) => `Shift ${i + 1} ${buildingName(b.id)}`));
            if (empty.length) confirm('Publish without a captain?', `${empty.join(', ')} ${empty.length > 1 ? 'have' : 'has'} no captain. Publish anyway?`, () => overwriteOk(() => { void go(); }));
            else overwriteOk(() => { void go(); });
          }} />
          <Button variant="secondary" label="Save draft" disabled={busy || !dirty} onPress={() => overwriteOk(() => { void save({ draft: plan }, 'Draft saved. Members don\'t see it until you publish.').then((ok) => { if (ok) saveDone(plan); }); })} />
          <Button icon={Wand2} variant="secondary" label="Auto-sort again" onPress={sort} />
          {(() => {
            // Two parts, one per shift, so each fits a post.
            const mail = mailParts(plan, s), bull = bulletinParts(plan, s);
            return (
              <View style={{ gap: space.sm, flexBasis: '100%' }}>
                <Text style={[type.body, { fontWeight: '600' }]}>Alliance mail</Text>
                <Row style={{ flexWrap: 'wrap' }}>
                  {mail.map((t, i) => <Button key={i} icon={Copy} variant="secondary" label={`Copy Part ${i + 1}`} onPress={() => { void copy(t, `Mail part ${i + 1}`); }} />)}
                </Row>
                <Text style={[type.body, { fontWeight: '600' }]}>Bulletin</Text>
                <Row style={{ flexWrap: 'wrap' }}>
                  {bull.map((t, i) => <Button key={i} icon={Copy} variant="secondary" label={`Copy Part ${i + 1}`} onPress={() => { void copy(t, `Bulletin part ${i + 1}`); }} />)}
                </Row>
                <Text style={type.caption}>Part 1 is Shift 1, part 2 is Shift 2. Change the look in the Event tab.</Text>
              </View>
            );
          })()}
          <Button icon={Copy} variant="secondary" label="Copy plan link" onPress={() => { void copy(eventLink(id), 'The plan link'); }} />
        </Row>
      </Card>
      <PlanBoard plan={plan} settings={s} live={view.live ? { ...view.live, absent } : null} showLoad find={false} onPick={(shift, pid) => setPick({ shift, id: pid })} />
      <BottomSheet visible={!!pick} onClose={() => setPick(null)} title={person ? `Move ${person.name}` : 'Move'} subtitle={pick && person ? `Shift ${pick.shift + 1} · T${person.tier} ${person.troop} · march ${fmtTroops(person.march)}${person.alt && person.altMarch ? ` · also ${person.alt} ${fmtTroops(person.altMarch)}` : ''}${person.rally ? ` · rally ${fmtTroops(person.rally)}` : ''}` : undefined} heightRatio={0.7}>
        {pick ? (
          <View style={{ gap: space.sm }}>
            {BUILDINGS.map((b) => {
              const bd = plan.shifts[pick.shift].buildings.find((x) => x.id === b.id)!;
              const wrongType = !!bd.troop && !!person && bd.troop !== person.troop && bd.troop !== person.alt;
              const full = !bd.members.includes(pick.id) && bd.members.length + (bd.captain && bd.captain !== pick.id ? 1 : 0) >= MAX_PER_BUILDING;
              return (
                <Card key={b.id} style={{ gap: space.xs }}>
                  <Text style={[type.body, { fontWeight: '700' }]}>{`${b.name}${bd.troop ? ` · ${bd.troop}` : ''}`}</Text>
                  <Text style={type.caption}>{bd.captain ? `Captain ${plan.people[bd.captain]?.name ?? ''}` : 'No captain'}{wrongType ? ` · not ${person?.troop}` : bd.troop && person?.alt === bd.troop && person.troop !== bd.troop ? ` · their 2nd type` : ''}</Text>
                  <Row style={{ flexWrap: 'wrap' }}>
                    <Button compact variant="secondary" label={at?.kind === 'member' && at.b === b.id ? 'Here now' : full ? `Full (${MAX_PER_BUILDING})` : 'Reinforce here'} disabled={(at?.kind === 'member' && at.b === b.id) || full} onPress={() => move({ kind: 'member', b: b.id })} />
                    <Button compact variant="secondary" label={at?.kind === 'captain' && at.b === b.id ? 'Captain now' : 'Make captain'} disabled={(at?.kind === 'captain' && at.b === b.id) || !person?.rally} onPress={() => move({ kind: 'captain', b: b.id })} />
                  </Row>
                </Card>
              );
            })}
            <Button variant="secondary" label={at?.kind === 'reserve' ? 'In reserves now' : 'Send to reserves'} disabled={at?.kind === 'reserve'} onPress={() => move({ kind: 'reserve' })} />
            {!person?.rally ? <Text style={type.caption}>Only players who ticked "I can captain" with a rally size can be made captain.</Text> : null}
          </View>
        ) : null}
      </BottomSheet>
    </View>
  );
}

// ---------- Battle day ----------

function BattleTab({ view, busy, save, setEdit }: { view: EventView; busy: boolean; setEdit: Dispatch<SetStateAction<PlanEdit | null>>; save: (p: Parameters<typeof conquestApi.save>[3], done?: string) => Promise<boolean> }) {
  const s = view.settings;
  const plan = view.pub;
  const now = currentShift(s, Date.now());
  const [shift, setShift] = useState<0 | 1>(now ?? 0);
  if (!plan) return <Card><Text style={type.bodySecondary}>Publish a plan first. Battle day uses the published plan.</Text></Card>;
  const live: Live = view.live ?? { absent: [], holdMin: 0, at: 0 };
  const setLive = (l: Partial<Live>) => save({ live: { ...live, ...l, at: Date.now() } });
  const hold = live.holdMin;
  const missing = plan.shifts[shift].buildings.filter((b) => live.absent.includes(absentKey(shift, b.id)));

  return (
    <View style={{ gap: space.md }}>
      <Row style={{ flexWrap: 'wrap', alignItems: 'stretch' }}>
        <Card style={{ flexGrow: 1, flexBasis: 220, gap: 4 }}>
          <Text style={type.caption}>Now</Text>
          <Text style={type.title}>{now === null ? 'Not during the hold' : `Shift ${now + 1}`}</Text>
          <Text style={type.caption}>{`Shift 1 ${shiftTimes(s, 0)} · Shift 2 ${shiftTimes(s, 1)}`}</Text>
        </Card>
        <Card accent={palette.gold} style={{ flexGrow: 2, flexBasis: 300, gap: space.sm }}>
          <Row style={{ justifyContent: 'space-between' }}><Text style={type.caption}>Hall of Might held in a row</Text><Text style={type.caption}>6 hours wins</Text></Row>
          <Text style={type.title}>{`${Math.floor(hold / 60)}h ${hold % 60}m of 6h`}</Text>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: palette.bg, overflow: 'hidden' }}><View style={{ height: '100%', width: `${Math.min(100, (hold / 360) * 100)}%`, backgroundColor: palette.gold }} /></View>
          <Row style={{ flexWrap: 'wrap' }}>
            <Button compact variant="secondary" label="−10 min" disabled={busy || hold <= 0} onPress={() => { void setLive({ holdMin: Math.max(0, hold - 10) }); }} />
            <Button compact variant="secondary" label="+10 min" disabled={busy || hold >= 360} onPress={() => { void setLive({ holdMin: Math.min(360, hold + 10) }); }} />
            <Button compact variant="secondary" label="Hall lost: reset" disabled={busy || !hold} onPress={() => confirm('Reset the hold time?', 'Use this when the Hall is lost: the 6 hours start again.', () => { void setLive({ holdMin: 0 }); })} />
          </Row>
          <Text style={type.caption}>Update this by hand from the game. Everyone with the link sees it.</Text>
        </Card>
      </Row>
      <Segmented options={['Shift 1', 'Shift 2'] as const} value={shift === 0 ? 'Shift 1' : 'Shift 2'} onChange={(v) => setShift(v === 'Shift 1' ? 0 : 1)} />
      {missing.length ? (
        <Card accent={palette.danger} style={{ backgroundColor: palette.dangerDim }}>
          <Text style={type.body}>{`${missing.map((b) => buildingName(b.id)).join(', ')}: captain not here. Tell that building's reinforcers in alliance chat, then swap in a reserve.`}</Text>
        </Card>
      ) : null}
      <Row style={{ flexWrap: 'wrap', alignItems: 'stretch' }}>
        {plan.shifts[shift].buildings.filter((b) => !b.captain && (b.id === 'hall' || b.members.length)).map((b) => (
          <Card key={b.id} accent={palette.danger} style={{ flexGrow: 1, flexBasis: 240, gap: space.sm }}>
            <Row style={{ justifyContent: 'space-between' }}><Text style={[type.body, { fontWeight: '700' }]}>{buildingName(b.id)}</Text><Text style={type.caption}>{b.troop ?? ''}</Text></Row>
            <Text style={[type.body, { color: palette.danger, fontWeight: '600' }]}>No captain</Text>
            <Text style={type.caption}>{b.members.length ? `Reinforcing: ${b.members.map((m) => plan.people[m]?.name).join(', ')}. ` : ''}Make someone captain in the Plan tab, then publish.</Text>
          </Card>
        ))}
        {plan.shifts[shift].buildings.filter((b) => b.captain).map((b) => {
          const k = absentKey(shift, b.id);
          const gone = live.absent.includes(k);
          const stand = gone ? suggestStandIn(plan, shift, b.id as BuildingId) : null;
          return (
            <Card key={b.id} accent={gone ? palette.danger : undefined} style={{ flexGrow: 1, flexBasis: 240, gap: space.sm }}>
              <Row style={{ justifyContent: 'space-between' }}><Text style={[type.body, { fontWeight: '700' }]}>{buildingName(b.id)}</Text><Text style={type.caption}>{b.troop ?? ''}</Text></Row>
              <Text style={[type.body, { fontWeight: '600' }]}>{`Captain: ${plan.people[b.captain!]?.name ?? '?'}`}</Text>
              <Text style={type.caption}>{b.members.length ? `Reinforcing: ${b.members.map((m) => plan.people[m]?.name).join(', ')}` : 'Holds alone'}</Text>
              <Row>
                <View style={{ flex: 1 }}><Chip label="Here" disabled={busy} active={!gone} color={palette.success} onPress={() => { if (gone) void setLive({ absent: live.absent.filter((x) => x !== k) }); }} /></View>
                <View style={{ flex: 1 }}><Chip label="Not here" disabled={busy} active={gone} color={palette.danger} onPress={() => { if (!gone) void setLive({ absent: [...live.absent, k] }); }} /></View>
              </Row>
              {gone ? (
                <View style={{ gap: space.xs }}>
                  <Text style={type.caption}>Reinforcers lose the captain's bonuses. Swap in a reserve of the same type:</Text>
                  {stand ? (
                    <Button variant="gold" label={`Make ${plan.people[stand]?.name} captain`} disabled={busy} onPress={async () => {
                      const next = movePerson(plan, shift, stand, { kind: 'captain', b: b.id as BuildingId }, s.capCounts);
                      const swap = (p: Plan) => movePerson(p, shift, stand, { kind: 'captain', b: b.id as BuildingId }, s.capCounts);
                      const draft = view.draft ? swap(view.draft) : next;
                      const before = JSON.stringify(view.draft ?? null);
                      const ok = await save({ pub: next, draft, live: { ...live, absent: live.absent.filter((x) => x !== k), at: Date.now() } }, `${plan.people[stand]?.name} is now captain. The plan link shows the change.`);
                      // Plan moves not saved yet get the same swap, so publishing them later keeps the new captain.
                      if (ok) setEdit((e) => (e ? { plan: swap(e.plan), base: e.base === before ? JSON.stringify(draft) : e.base } : e));
                    }} />
                  ) : <Text style={[type.caption, { color: palette.warning }]}>{`No ${b.troop ?? ''} reserve on this shift. Move someone in the Plan tab.`}</Text>}
                </View>
              ) : null}
            </Card>
          );
        })}
      </Row>
      <Card style={{ gap: 4 }}>
        <Text style={[type.body, { fontWeight: '700' }]}>Reserves this shift</Text>
        <Text style={type.bodySecondary}>{plan.shifts[shift].reserves.length ? plan.shifts[shift].reserves.map((m) => { const p = plan.people[m]; return p ? `${p.name} (T${p.tier} ${p.troop}${p.rally ? `, can captain, rally ${fmtTroops(p.rally)}` : ''})` : ''; }).join(' · ') : 'No reserves.'}</Text>
      </Card>
    </View>
  );
}
