import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Button, Card, Screen, Segmented, hapticSuccess } from '@/components/ui';
import { showMessage } from '@/components/ui/showMessage';
import { Organiser } from '@/components/conquest/Organiser';
import { PlanBoard } from '@/components/conquest/PlanBoard';
import { SignupForm } from '@/components/conquest/SignupForm';
import { palette, space, type } from '@/theme';
import { buildingName, fmtTroops, shiftTimes, type Signup } from '@/lib/conquest';
import { ApiError, acceptLeaderKey, conquestApi, useConquest, type EventView } from '@/services/conquestApi';

/** One Conquest of Lords event. Leaders (with the leader key) organise; everyone else signs up and sees the plan. */
export default function ConquestEvent() {
  const params = useLocalSearchParams<{ id: string; k?: string }>();
  // Chat apps sometimes add a full stop or bracket to the end of a link; an event id is always 6 letters and numbers.
  const raw = String(params.id ?? '');
  const id = /^[A-Za-z0-9]{6}(?![A-Za-z0-9])/.exec(raw)?.[0] ?? raw;
  const store = useConquest();
  const [view, setView] = useState<EventView | null>(null);
  const [error, setError] = useState('');
  const key = store.lead[id]?.key;
  const sid = store.mine[id]?.sid;

  // A leader link (?k=…) is remembered on this device and then taken out of the address bar.
  useEffect(() => {
    void store.load().then(async () => {
      const k = /^[A-Za-z0-9]{20,64}/.exec(String(params.k ?? ''))?.[0];
      if (k) {
        await acceptLeaderKey(id, k);
        router.replace(`/cl/${id}`);
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Refreshes can overlap a save or each other: an older answer never replaces a newer one. */
  const asked = useRef(0), shownFrom = useRef(0);
  const reload = useCallback(async () => {
    const turn = ++asked.current;
    const st = useConquest.getState();
    const v = await conquestApi.get(id, { key: st.lead[id]?.key, sid: st.mine[id]?.sid });
    if (turn < shownFrom.current) return;
    shownFrom.current = turn;
    setView((cur) => (cur && cur.rev > v.rev && cur.leader === v.leader ? cur : v)); setError('');
    const label = { title: v.settings.title, date: v.settings.date, at: Date.now() };
    if (v.leader && st.lead[id]) st.rememberLead(id, st.lead[id]!.key, label);
    if (st.mine[id]) st.rememberMine(id, st.mine[id]!.sid, label);
  }, [id]);
  useEffect(() => {
    if (!store.loaded) return;
    reload().catch((e: Error) => setError(e.message));
  }, [store.loaded, key, reload]);
  // The plan and battle day refresh by themselves every minute while the page is open.
  useEffect(() => { const t = setInterval(() => { reload().catch(() => undefined); }, 60_000); return () => clearInterval(t); }, [reload]);

  const title = view?.settings.title || 'Conquest of Lords';
  if (error) {
    return (
      <Screen><Stack.Screen options={{ title: 'Conquest of Lords' }} />
        <Card style={{ gap: space.sm }}><Text style={type.heading}>Couldn't open this event</Text><Text style={type.bodySecondary}>{error}</Text>
          <Button variant="secondary" label="Try again" onPress={() => { reload().catch((e: Error) => setError(e.message)); }} /></Card>
      </Screen>
    );
  }
  if (!view) return <Screen><Stack.Screen options={{ title: 'Conquest of Lords' }} /><View style={{ padding: space.xxl, alignItems: 'center' }}><ActivityIndicator color={palette.cyan} /></View></Screen>;

  const s = view.settings;
  return (
    <Screen wide>
      <Stack.Screen options={{ title }} />
      <View style={{ gap: space.lg }}>
        <View style={{ gap: space.xs }}>
          <Text style={[type.label, { color: palette.textSecondary }]}>{view.leader ? 'ORGANISER · LEADER LINK' : 'CONQUEST OF LORDS'}</Text>
          <Text style={type.display}>{title}</Text>
          <Text style={type.bodySecondary}>{`${s.date || 'Date not set'} · Shift 1 ${shiftTimes(s, 0)} · Shift 2 ${shiftTimes(s, 1)}`}</Text>
        </View>
        {view.leader && key ? <Organiser id={id} leaderKey={key} view={view} reload={reload} setView={setView} /> : <Member id={id} view={view} sid={sid} reload={reload} />}
      </View>
    </Screen>
  );
}

function Member({ id, view, sid, reload }: { id: string; view: EventView; sid?: string; reload: () => Promise<void> }) {
  const s = view.settings;
  const store = useConquest();
  const [tab, setTab] = useState<'The plan' | 'My sign-up'>(view.pub ? 'The plan' : 'My sign-up');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(!view.mine);
  const closed = s.closesAt !== null && Date.now() > s.closesAt;
  const live = view.live;

  const send = async (data: Signup) => {
    setBusy(true);
    try {
      const token = sid ?? conquestApi.newToken();
      // Remembered before sending: if the answer gets lost, trying again changes the same sign-up instead of adding a second.
      store.rememberMine(id, token, { title: s.title, date: s.date, at: Date.now() });
      try { await conquestApi.signup(id, token, data); } catch (e) {
        if (!sid && e instanceof ApiError && e.status >= 400 && e.status < 500) store.forgetMine(id);
        throw e;
      }
      store.setLast(data);
      hapticSuccess(); setEditing(false);
      await reload().catch(() => showMessage('Your sign-up is sent', "But the page couldn't be refreshed. It updates by itself within a minute."));
    } catch (e) { showMessage("Couldn't send your sign-up", (e as Error).message); } finally { setBusy(false); }
  };
  const withdraw = () => Alert.alert('Withdraw your sign-up?', 'You are taken off the list. You can sign up again while sign-ups are open.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Withdraw', style: 'destructive', onPress: () => { void doWithdraw(); } },
  ]);
  const doWithdraw = async () => {
    if (!sid) return;
    try {
      await conquestApi.withdraw(id, sid);
      store.forgetMine(id); setEditing(true);
      await reload().catch(() => showMessage('You are off the list', "But the page couldn't be refreshed. It updates by itself within a minute."));
    } catch (e) { showMessage("Couldn't withdraw", (e as Error).message); }
  };
  const m = view.mine;

  const signup = (
    <View style={{ gap: space.md }}>
      {m && !editing ? (
        <Card accent={palette.success} style={{ gap: space.sm, backgroundColor: palette.successDim }}>
          <Text style={[type.heading, { color: palette.success }]}>You're signed up</Text>
          <Text style={type.body}>{`${m.name}${m.tag ? ` [${m.tag}]` : ''} · T${m.tier} ${m.troop} · march ${fmtTroops(m.march)}${m.alt && m.altMarch ? ` · also ${m.alt} ${fmtTroops(m.altMarch)}` : ''}${m.captain ? ` · captain, rally ${fmtTroops(m.rally)}` : ' · reinforcer'} · ${m.shifts[0] && m.shifts[1] ? 'both shifts' : m.shifts[0] ? 'Shift 1' : 'Shift 2'}`}</Text>
          <Text style={type.caption}>{view.pub ? 'The plan is out: check the plan tab for your building.' : 'Your organiser will publish the plan to this same link.'}</Text>
          {!closed ? (
            <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
              <Button variant="secondary" label="Change my answers" onPress={() => setEditing(true)} />
              <Button variant="ghost" label="Withdraw" onPress={() => { void withdraw(); }} />
            </View>
          ) : <Text style={type.caption}>Sign-ups have closed. Ask your organiser to change anything.</Text>}
        </Card>
      ) : closed ? (
        <Card style={{ gap: space.xs }}><Text style={type.heading}>Sign-ups have closed</Text><Text style={type.bodySecondary}>{`This link is fine, but sign-ups stopped on ${new Date(s.closesAt!).toISOString().slice(0, 16).replace('T', ' at ')} UTC. Your organiser can still add you, or open sign-ups again in the event settings.`}</Text></Card>
      ) : (
        <>
          <Text style={type.bodySecondary}>{`Two 3-hour shifts hold the Hall of Might for the 6 hours that win.${s.closesAt ? ` Sign-ups close ${new Date(s.closesAt).toISOString().slice(0, 16).replace('T', ' ')} UTC.` : ''} ${view.count} signed up so far.`}</Text>
          <SignupForm settings={s} initial={m ?? store.last} submitLabel={m ? 'Update my sign-up' : 'Sign me up'} busy={busy} onSubmit={(d) => { void send(d); }} />
        </>
      )}
    </View>
  );

  if (!view.pub) return signup;
  const missing = live?.absent ?? [];
  return (
    <View style={{ gap: space.md }}>
      <Segmented options={['The plan', 'My sign-up'] as const} value={tab} onChange={setTab} />
      {tab === 'The plan' ? (
        <View style={{ gap: space.md }}>
          {live && live.holdMin > 0 ? <Card accent={palette.gold}><Text style={type.body}>{`Hall of Might held ${Math.floor(live.holdMin / 60)}h ${live.holdMin % 60}m of 6h in a row.`}</Text></Card> : null}
          {missing.length ? (
            <Card accent={palette.danger} style={{ backgroundColor: palette.dangerDim }}>
              <Text style={type.body}>{`Captain not here: ${missing.map((k) => { const [sh, b] = k.split(':'); return `Shift ${Number(sh) + 1} ${buildingName(b as never)}`; }).join(', ')}. Watch alliance chat for where to reinforce.`}</Text>
            </Card>
          ) : null}
          <PlanBoard plan={view.pub} settings={s} live={live} you={view.you} />
          <Text style={type.caption}>Captains go in first and hold. Everyone else reinforces their own building with the troop type shown. This page refreshes by itself every minute.</Text>
        </View>
      ) : signup}
    </View>
  );
}
