import { BottomSheet, Button } from '@/components/ui';
/**
 * The Living Kingdom: Home's welcome banner. One state at a time (morning, afternoon, evening, night) chosen from
 * the server clock; the text is real native text on a navy panel, so it stays readable if both media fail.
 * Desktop: castle art on the right at close to its natural 1080 × 356 shape, navy gradient behind the text on the left.
 * Phone: a shallow panorama with the castle visible, fading into a navy text area underneath.
 */
import { memo, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { CalendarSync, Gift, Hourglass, Pause, Pencil, Play, SlidersHorizontal } from 'lucide-react-native';
import { router } from 'expo-router';
import { useShallow } from 'zustand/react/shallow';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { useDesktop } from '@/lib/layout';
import { cycleForDate, formatDuration, msUntilUtcMidnight, rotationWeek } from '@/lib/time';
import { useUi } from '@/store/useUi';
import { welcome } from '@/lib/kingdom';
import { motionLabel, motionWanted, toggleMotion } from '@/lib/sceneMotion';
import { palette, radius, space, type } from '@/theme';
import { KINGDOM_RATIO } from './kingdomAssets';
import { KingdomArt } from './KingdomArt';
import { ChristmasLights, isChristmasDay } from './ChristmasLights';
import { useKingdomPhase, useStillsPreferred } from './useKingdomClock';

const NAVY = '#0A1428';
const IVORY = '#F6EEDC';
const GOLD_BORDER = 'rgba(242, 201, 76, 0.28)';

export const KingdomBanner = memo(function KingdomBanner({ onCustomise }: { onCustomise?: () => void }) {
  const desktop = useDesktop();
  const { width: winW } = useWindowDimensions();
  const [w, setW] = useState(0);
  const phase = useKingdomPhase();
  const { reduced, saveData } = useStillsPreferred();
  const stillsByDefault = reduced || saveData;
  const pref = useAppStore((s) => s.kingdomMotion ?? 'auto');
  const setPref = useAppStore((s) => s.setKingdomMotion);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const motion = motionWanted(pref, stillsByDefault) && !failed;
  // Before the first layout, estimate the content width (window minus the desktop sidebar and gutters).
  const width = w || Math.max(320, winW - 290);

  const xmas = isChristmasDay(useNow(60_000));
  const lights = xmas ? <ChristmasLights count={desktop ? 22 : 12} motion={motion} /> : null;
  const art = <KingdomArt phase={phase} motion={motion} instant={reduced} onPlaying={setPlaying} onFailed={() => setFailed(true)} />;
  // One discreet menu for the secondary controls: Customise Home, Edit castle, scenery motion and the tour.
  const [menu, setMenu] = useState(false);
  const toggle = (
    <View style={{ position: 'absolute', right: 10, bottom: 10 }}>
      <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel="Home options" hitSlop={6}
        style={({ pressed, focused }: { pressed: boolean; focused?: boolean }) => ({ height: 36, minWidth: 36, paddingHorizontal: 10, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
          backgroundColor: pressed ? 'rgba(10,20,40,0.95)' : 'rgba(10,20,40,0.7)', borderWidth: focused ? 2 : 1, borderColor: focused ? palette.cyan : GOLD_BORDER })}>
        <SlidersHorizontal size={14} color={palette.gold} />
        <Text style={[type.caption, { color: IVORY, fontWeight: '600' }]}>Options</Text>
      </Pressable>
      <BottomSheet visible={menu} onClose={() => setMenu(false)} title="Home options" heightRatio={0.5}>
        <View style={{ gap: space.sm }}>
          {onCustomise ? <Button variant="secondary" label="Customise Home" onPress={() => { setMenu(false); onCustomise(); }} /> : null}
          <Button variant="secondary" label="Edit castle" onPress={() => { setMenu(false); router.push('/profile' as never); }} />
          {failed ? null : <Button variant="secondary" label={motion ? 'Pause scenery' : 'Play scenery'} onPress={() => setPref(toggleMotion(pref, stillsByDefault))} />}
          <Button variant="secondary" label="Show me around" onPress={() => { setMenu(false); useUi.getState().openTour(); }} />
        </View>
      </BottomSheet>
    </View>
  );

  void playing;

  if (desktop) {
    // Natural shape, kept between 220 and 320 px tall so the daily content stays close; grows for large text.
    const h = Math.max(220, Math.min(320, Math.round(width / KINGDOM_RATIO)));
    return (
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ minHeight: h, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: GOLD_BORDER, backgroundColor: NAVY, marginBottom: space.md, justifyContent: 'center' }}>
        {art}
        <Fade dir="x" />
        {lights}
        <View style={{ maxWidth: '55%', minWidth: 280, paddingHorizontal: space.xl, paddingVertical: space.lg }}><Copy big /></View>
        {toggle}
      </View>
    );
  }
  // Pure aspect sizing (no measuring), so the first paint already has the final height.
  return (
    <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: GOLD_BORDER, backgroundColor: NAVY, marginBottom: space.md }}>
      <View style={{ width: '100%', aspectRatio: KINGDOM_RATIO / 1.2, minHeight: 120, maxHeight: 180 }}>
        {art}
        <Fade dir="y" />
        {lights}
        {toggle}
      </View>
      <View style={{ paddingHorizontal: space.md, paddingBottom: space.md, marginTop: -space.sm }}><Copy /></View>
    </View>
  );
});

/** Navy blend: from the left on desktop, into the bottom on phones. */
function Fade({ dir }: { dir: 'x' | 'y' }) {
  const id = `kfade${dir}`;
  return (
    <Svg pointerEvents="none" accessible={false} style={dir === 'x' ? { position: 'absolute', top: 0, bottom: 0, left: 0, width: '68%', height: '100%' } : { position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: '55%' }}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2={dir === 'x' ? '1' : '0'} y2={dir === 'x' ? '0' : '1'}>
          {dir === 'x'
            ? [<Stop key="a" offset="0" stopColor={NAVY} stopOpacity="0.96" />, <Stop key="b" offset="0.55" stopColor={NAVY} stopOpacity="0.72" />, <Stop key="c" offset="1" stopColor={NAVY} stopOpacity="0" />]
            : [<Stop key="a" offset="0" stopColor={NAVY} stopOpacity="0" />, <Stop key="b" offset="1" stopColor={NAVY} stopOpacity="1" />]}
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/** Welcome text. Only the countdown line re-renders every second. */
function Copy({ big }: { big?: boolean }) {
  const s = useAppStore(useShallow((x) => ({ name: x.realm?.lordName?.trim() || x.profiles.find((p) => p.id === x.activeProfile)?.name, citadel: x.citadel, troopFocus: x.troopFocus, anchor: x.aceLordAnchorWeek, realm: x.realm?.number, heroes: Object.keys(x.roster ?? {}).length, confirmed: x.cycleConfirmed })));
  const day = useNow(60_000);
  const returning = !!s.citadel?.levelSet || s.heroes > 0;
  const base = welcome({ name: s.name, citadelLevel: s.citadel?.from, citadelSet: s.citadel?.levelSet, troopFocus: s.troopFocus, cycle: s.confirmed ? cycleForDate(day, s.anchor) : undefined, hour: day.getHours(), realm: s.realm, returning });
  // Christmas Day: the greeting becomes a Christmas wish (the rest of the banner is unchanged).
  const xmas = isChristmasDay(day);
  const w = xmas ? (base.heading ? { ...base, greeting: 'MERRY CHRISTMAS' } : { ...base, greeting: 'Merry Christmas from Frozen Codex' }) : base;
  return (
    <View style={{ gap: 4 }}>
      {w.heading ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {xmas ? <Gift size={13} color={palette.gold} /> : null}
            <Text style={[type.caption, { color: palette.gold, letterSpacing: 3, fontWeight: '700' }]}>{w.greeting}</Text>
          </View>
          <Text accessibilityRole="header" style={{ fontFamily: 'Cinzel_700Bold', color: IVORY, fontSize: big ? 38 : 28, lineHeight: big ? 46 : 34 }}>{w.heading}</Text>
        </>
      ) : (
        <Text accessibilityRole="header" style={{ fontFamily: 'Cinzel_700Bold', color: IVORY, fontSize: big ? 30 : 22, lineHeight: big ? 38 : 30 }}>{w.greeting}</Text>
      )}
      {xmas ? <Text style={[type.body, { color: IVORY }]}>Wishing you and your alliance a very merry Christmas. Thank you for being part of the kingdom this year.</Text> : null}
      {w.meta.length ? <Text style={[type.body, { color: palette.text, opacity: 0.92 }]}>{w.meta.join('  ·  ')}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: space.md }}>
        <ResetLine />
        <CycleLine />
      </View>
    </View>
  );
}

function ResetLine() {
  const now = useNow(1000);
  const ms = msUntilUtcMidnight(now);
  // Screen readers get a minute-level label and no live region, so nothing is announced each tick.
  const mins = Math.ceil(ms / 60_000);
  return (
    <View accessible accessibilityLabel={`Daily reset in ${Math.floor(mins / 60)} hours ${mins % 60} minutes`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
      <Hourglass size={15} color={palette.gold} />
      <Text style={[type.body, { color: palette.gold, fontVariant: ['tabular-nums'] }]}>{`Daily reset in ${formatDuration(ms)}`}</Text>
    </View>
  );
}

/** The event cycle, tappable: opens the shared cycle-week picker (same setting as Realm information and Events). */
function CycleLine() {
  const now = useNow(60_000);
  const s = useAppStore(useShallow((x) => ({ al: x.aceLordAnchorWeek, rot: x.rotationAnchorWeek, confirmed: x.cycleConfirmed })));
  const open = useUi((x) => x.setCyclePicker);
  const cycle = cycleForDate(now, s.al);
  const week = rotationWeek(now, s.rot);
  return (
    <Pressable onPress={() => open(true)} accessibilityRole="button" accessibilityLabel={`${cycle} week, rotation week ${week} of 4${s.confirmed ? '' : ', not confirmed yet'}. Change event cycle`} hitSlop={6}
      style={({ focused }: { pressed: boolean; focused?: boolean }) => ({ flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1, maxWidth: '100%', alignItems: 'center', gap: 6, marginTop: 6, minHeight: 28, borderRadius: 6, borderWidth: focused ? 2 : 0, borderColor: palette.cyan })}>
      <CalendarSync size={14} color={cycle === 'Ace Lord' ? palette.gold : palette.cyan} />
      <Text style={[type.body, { color: cycle === 'Ace Lord' ? palette.gold : palette.cyan, textDecorationLine: 'underline' }]}>{`${cycle} · week ${week} of 4`}</Text>
      {!s.confirmed ? <Text style={[type.caption, { color: palette.warning }]}>Expected · Confirm event week</Text> : null}
    </Pressable>
  );
}
