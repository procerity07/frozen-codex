import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { Stack, router, type Href } from 'expo-router';
import { ArrowUp, ChevronRight, MessageCircleQuestion, MessagesSquare } from 'lucide-react-native';
import { haptic } from '@/components/ui';
import { openDiscord } from '@/components/domain/DiscordLink';
import { listHeroes, listSophia } from '@/db/repo';
import { STARTERS, ask, handoff, type HelperAnswer, type HelperTopic } from '@/lib/helper';
import { SEARCHABLE_TOOLS } from '@/lib/toolCatalog';
import { useKeyboardInset } from '@/lib/useKeyboardInset';
import { useAppStore } from '@/store/useAppStore';
import { currentEvents, useLiveData } from '@/store/useLiveData';
import { palette, radius, space, tint, type } from '@/theme';
import type { Hero, SophiaQuestion } from '@/types/game';

const TOOLS = SEARCHABLE_TOOLS.map((t) => ({ label: t.label, sub: t.sub, href: String(t.href), keys: t.keys }));
interface Turn { id: number; q: string; a: HelperAnswer }
/** This visit's questions, so going to a page and back keeps them. Never saved or sent anywhere. */
const chat: { turns: Turn[]; topic?: HelperTopic; next: number } = { turns: [], next: 1 };

/** Ask the Codex: typed questions answered from the app's own data (see lib/helper). */
export default function HelperScreen() {
  const [turns, setTurns] = useState(chat.turns);
  const [text, setText] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);
  const tops = useRef<Record<number, number>>({});
  const inset = useKeyboardInset();
  const live = useRef<{ heroes?: Hero[]; sophia?: SophiaQuestion[] }>({});
  useEffect(() => {
    listHeroes().then((h) => { live.current.heroes = h; }).catch(() => undefined);
    listSophia().then((x) => { if (x.length) live.current.sophia = x; }).catch(() => undefined);
  }, []);

  const send = (raw: string) => {
    const q = raw.trim(); if (!q) return;
    haptic();
    const s = useAppStore.getState();
    const a = ask(q, {
      now: new Date(), events: currentEvents(), codes: useLiveData.getState().giftCodes, claimedCodes: s.claimedCodes,
      anchors: { aceLordAnchorWeek: s.aceLordAnchorWeek, rotationAnchorWeek: s.rotationAnchorWeek }, cycleConfirmed: s.cycleConfirmed, allianceTimes: s.allianceTimes,
      citadel: s.citadel.levelSet ? s.citadel.from : undefined, tools: TOOLS, topic: chat.topic, ...live.current,
    });
    chat.topic = a.topic ?? chat.topic;
    chat.turns = [...chat.turns, { id: chat.next++, q, a }].slice(-30);
    setTurns(chat.turns); setText('');
  };
  useEffect(() => { if (handoff.q) { const q = handoff.q; handoff.q = ''; send(q); } }, []);
  const clear = () => { chat.turns = []; chat.topic = undefined; tops.current = {}; setTurns([]); };
  const last = turns[turns.length - 1];

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, paddingBottom: inset }}>
      <Stack.Screen options={{ title: 'Ask the Codex' }} />
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={st.list}>
        {turns.length ? null : (
          <View style={{ alignItems: 'center', gap: space.sm, paddingTop: space.xxl }}>
            <View style={st.badge}><MessageCircleQuestion size={30} color={palette.gold} strokeWidth={1.6} /></View>
            <Text style={[type.title, { textAlign: 'center' }]}>What do you want to know?</Text>
            <Text style={[type.bodySecondary, { textAlign: 'center', maxWidth: 420 }]}>Ask about events, costs, heroes, gift codes or guides. Answers come from Frozen Codex, and your questions stay on this device.</Text>
            <Chips items={STARTERS} onPick={send} center />
          </View>
        )}
        {turns.map((x) => (
          <View key={x.id} style={{ gap: space.sm }} onLayout={(e) => {
            // Bring a new question to the top, so its answer reads from the start.
            const y = e.nativeEvent.layout.y; const isNew = tops.current[x.id] === undefined; tops.current[x.id] = y;
            if (isNew && x.id === last?.id) setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, y - space.sm), animated: true }), 30);
          }}>
            <View style={st.mine}><Text style={[type.body, { color: palette.text }]}>{x.q}</Text></View>
            <Answer a={x.a} />
            {x.id === last?.id ? (<>
              {x.a.chips?.length ? <Chips items={x.a.chips} onPick={send} /> : null}
              <Pressable onPress={openDiscord} accessibilityRole="link" style={st.discord}>
                <MessagesSquare size={14} color={palette.cyan} /><Text style={[type.caption, { color: palette.cyan }]}>{x.a.found ? "Didn't help? Ask on Discord" : 'Ask players on Discord'}</Text>
              </Pressable>
            </>) : null}
          </View>
        ))}
        {turns.length > 1 ? <Pressable onPress={clear} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center' }}><Text style={[type.caption, { color: palette.textSecondary }]}>Clear questions</Text></Pressable> : null}
      </ScrollView>
      <View style={st.bar}>
        <TextInput value={text} onChangeText={setText} onSubmitEditing={() => send(text)} submitBehavior="submit" returnKeyType="send" maxLength={200} placeholder="Ask a question…" placeholderTextColor={palette.textMuted}
          accessibilityLabel="Your question" style={st.input} />
        <Pressable onPress={() => send(text)} disabled={!text.trim()} accessibilityRole="button" accessibilityLabel="Send question" style={[st.send, !text.trim() && { opacity: 0.4 }]}><ArrowUp size={22} color={palette.bg} strokeWidth={2.5} /></Pressable>
      </View>
    </View>
  );
}

function Answer({ a }: { a: HelperAnswer }) {
  return (
    <View style={[st.answer, !a.found && { borderColor: palette.border }]}>
      <Text style={[type.heading, { color: a.found ? palette.gold : palette.text }]}>{a.title}</Text>
      {a.lines.map((l, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: space.sm }}>
          {a.lines.length > 1 ? <View style={st.dot} /> : null}
          <Text style={[type.body, { flex: 1 }]} selectable>{l}</Text>
        </View>
      ))}
      {a.note ? <Text style={type.caption}>{a.note}</Text> : null}
      {a.links.length ? (
        <View style={st.links}>
          {a.links.map((l) => (
            <Pressable key={l.href + l.label} onPress={() => { haptic(); router.push(l.href as Href); }} accessibilityRole="link" style={({ pressed }) => [st.link, pressed && { opacity: 0.7 }]}>
              <Text style={[type.body, { color: palette.cyan, flex: 1 }]} numberOfLines={2}>{l.label}</Text><ChevronRight size={16} color={palette.cyan} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Chips({ items, onPick, center }: { items: string[]; onPick: (q: string) => void; center?: boolean }) {
  return (
    <View style={[st.chips, center && { justifyContent: 'center', marginTop: space.md }]}>
      {items.map((c) => <Pressable key={c} onPress={() => onPick(c)} accessibilityRole="button" style={({ pressed }) => [st.chip, pressed && { opacity: 0.7 }]}><Text style={[type.body, { fontSize: 14 }]}>{c}</Text></Pressable>)}
    </View>
  );
}

const st = StyleSheet.create({
  list: { padding: space.lg, gap: space.lg, paddingBottom: space.xxl, width: '100%', maxWidth: 760, alignSelf: 'center' },
  badge: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: palette.gold, backgroundColor: palette.surface },
  mine: { alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: tint(palette.cyan, 0.18), borderWidth: 1, borderColor: tint(palette.cyan, 0.45), borderRadius: radius.lg, borderBottomRightRadius: 4, paddingHorizontal: space.md, paddingVertical: space.sm },
  answer: { backgroundColor: palette.surface, borderWidth: 1, borderColor: tint(palette.gold, 0.45), borderRadius: radius.lg, borderTopLeftRadius: 4, padding: space.md, gap: space.sm },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: palette.gold, marginTop: 9 },
  links: { borderTopWidth: 1, borderTopColor: palette.border, marginTop: space.xs },
  link: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: space.md, borderRadius: 20, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  discord: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 36, alignSelf: 'flex-start' },
  bar: { flexDirection: 'row', gap: space.sm, padding: space.md, borderTopWidth: 1, borderTopColor: palette.border, backgroundColor: palette.bg, width: '100%', maxWidth: 760, alignSelf: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 46, borderRadius: 23, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, color: palette.text, paddingHorizontal: space.lg, fontSize: 16 },
  send: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.cyan },
});
