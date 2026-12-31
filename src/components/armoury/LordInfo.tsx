/**
 * Lord Info: the armoury as one scene, with a player's own equipment placed around it.
 * Shows only what the player entered. Pictures are the app's own art; slot icons come from artFor (see art.tsx).
 */
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ArrowUp, Calculator, Cloudy, Droplet, Flame, Footprints, Gem, LayoutGrid, Leaf, PenTool, Plus, ScanLine, Scroll, Shirt, Snowflake, Star, Sword, Trees, Wand, Watch, Wind, Zap, type LucideIcon } from 'lucide-react-native';
import { BottomSheet, haptic } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { PIECE_BY_KEY, affordability, groupsOf, piecesOf, type ArmourySection, type EquipKind, type Piece } from '@/lib/armoury';
import { SET_GEAR, pieceName, wornStars, type SetGearId, type SetGearSlot } from '@/lib/setGear';
import { SLOTS } from '@/lib/equipFocus';
import { DRACONIC_SLOTS, type DraconicQuality } from '@/data/seed/draconicStones';
import { DRACONIC_QUALITY_COLOR, setSlot } from '@/lib/draconic';
import { palette, radius, space, troopColors } from '@/theme';
import { artFor } from './art';
import { SlotCard } from './Draconic';
import { SetGearSheet, SetGearTotals, SetGearUse } from './SetGear';
import { useActivePlan, useEquip } from './parts';

const HALL = require('../../../assets/codex/hall-of-legends-mobile.webp');
const DRAGON = require('../../../assets/events/dragon.jpg');
const NIGHT = require('../../../assets/events/shadow-expedition.jpg');
const GATE = require('../../../assets/events/infernal-gate.jpg');
const CRYSTAL = require('../../../assets/events/holystones.jpg');
const FOREST = require('../../../assets/kingdom/night.webp');
const SCENE_H = 470;
/** Very narrow phones get slightly smaller slots, wheel and tab labels. */
const useSmall = () => useWindowDimensions().width < 360;
const RED = '#F0522B';

const TABS: { id: ArmourySection; label: string }[] = [
  { id: 'gear', label: 'Gear' }, { id: 'rune', label: 'Rune' }, { id: 'totem', label: 'Totem' }, { id: 'holystone', label: 'Holystone' }, { id: 'draconic', label: 'Draconic Stone' },
];

type SlotIcon = (p: { size: number; color: string; strokeWidth?: number }) => ReactNode;
const glyph = (d: string): SlotIcon => function Glyph({ size, color, strokeWidth = 1.6 }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={d} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" /></Svg>;
};
/** Slots whose stock icon doesn't look like the piece. */
const ICONS: Record<string, SlotIcon> = {
  Helm: glyph('M12 2v4 M5 11a7 7 0 0 1 14 0v6l-4 5h-1.5v-7 M10.5 15v7H9l-4-5v-6 M7.5 12.5l4.5 1.5 4.5-1.5'),
  Armour: glyph('M8 3c1 2 7 2 8 0l4 2 1 5-3 1v6l-3 4H9l-3-4v-6l-3-1 1-5z M12 6v14 M6.5 11c2 2 4 2 5.5 1 1.500 1 3.500 1 5.500-1'),
  Bear: glyph('M5 8a2.500 2.500 0 1 1 3-3.500 9 9 0 0 1 8 0A2.500 2.500 0 1 1 19 8c1.500 3 1 7-2 10l-3 3h-4l-3-3C4 15 3.500 11 5 8z M8.500 11l1.500 .7 M15.500 11l-1.500 .7 M10 16h4l-2 2z'),
  Wolf: glyph('M4 2l4.500 4.500h7L20 2l1 10-4 3-2.500 6h-5L7 15l-4-3z M8 10.500l2.500 1.500 M16 10.500l-2.500 1.500 M10.500 18h3l-1.500 1.500z'),
};

/** One symbol per troop type: a warrior's crested helmet, a bow, a horse, and all three helped at once. */
const TROOP_ICON: Record<string, SlotIcon> = {
  Infantry: glyph('M4 12C3 5 9 2 14 2.500c4 .5 6.500 3 6.500 7 M7 12a6 6 0 0 1 12 0v4l-3 6h-2.500v-6l3-3.500H11v3.500l1 6H9.500L7 17z'),
  Archer: glyph('M6 3c9 1 14 6 15 15 M6 3l15 15 M3.500 20.500L18.500 5.500 M14 5.500h4.500V10 M3.500 20.500v-4 M3.500 20.500h4'),
  Cavalry: glyph('M8 21h11c0-6 1-9-1-13-1.500-3-4-4-6-4.500V2L9.500 4.500C7 6 5 10 4 13l2 2.500 3-1.500c1.500 0 2.500-.5 3.500-1.500 0 3-4.500 4-4.500 8.500z M10 8.500h.01 M15.500 7c1.500 3 2 6 1.500 10'),
  Troop: glyph('M12 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z M6 20c0-4 2.500-6.500 6-6.500s6 2.500 6 6.500z M5 11.500a2.500 2.500 0 1 1 1-4.500 M19 11.500a2.500 2.500 0 1 0-1-4.500 M2 18c0-2 1-3.500 2.500-4 M22 18c0-2-1-3.500-2.500-4'),
};
const troopTone = (t: string) => (troopColors as Record<string, string>)[t] ?? '#D9C2FF';

/** The troop a piece is for: gear by the troop that gets its ATK, runes and totems by their own troop. */
const troopOf = (p: Piece): string | undefined => (p.kind === 'gear' ? p.attack : p.kind === 'rune' ? p.short : p.kind === 'totem' ? p.troops[0] : undefined);

/** Troop symbol and name under a slot, so the type never depends on colour alone. */
function TroopTag({ troop, atk }: { troop: string; atk?: boolean }) {
  const Icon = TROOP_ICON[troop]!; const tone = troopTone(troop);
  return (
    <View style={[st.tag, { borderColor: tone }]}>
      {atk ? <Icon size={13} color={tone} strokeWidth={2} /> : null}
      <Text style={[st.tagText, { color: tone }]} numberOfLines={1}>{troop === 'Troop' ? 'All troops' : troop}</Text>
    </View>
  );
}

/** 1 to 5 gold stars; from 6★ on, one red star per star above 5 (as the game shows them). */
function Stars({ n, size = 11 }: { n?: number; size?: number }) {
  if (!n) return null;
  const red = n > 5;
  const c = red ? RED : palette.gold;
  return <View style={{ flexDirection: 'row', justifyContent: 'center' }}>{Array.from({ length: red ? n - 5 : n }, (_, i) => <Star key={i} size={size} color={c} fill={c} />)}</View>;
}

export function LordInfo({ section, go, onPiece, gearSet }: { section: EquipKind | 'draconic'; go: (s: ArmourySection) => void; onPiece: (key: string) => void; gearSet?: string }) {
  const [kit, setKit] = useState<Kit>(gearSet && gearSet in SET_GEAR ? (gearSet as SetGearId) : 'combat');
  const small = useSmall();
  return (
    <View style={st.frame}>
      <View style={{ height: SCENE_H }}>
        {section === 'gear' ? <GearScene onPiece={onPiece} kit={kit} setKit={setKit} /> : section === 'draconic' ? <DraconicScene /> : <SetScene key={section} kind={section} onPiece={onPiece} />}
        <View style={st.titleRow} pointerEvents="box-none">
          <View style={st.title}><Text style={st.titleText} accessibilityRole="header">Lord Info</Text></View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Round icon={LayoutGrid} label="Armoury overview" onPress={() => go('overview')} />
            <Round icon={Calculator} label="Upgrade Planner" onPress={() => go('planner')} />
            <Round icon={ScanLine} label="Scan equipment" onPress={() => router.push('/tools/scan-equipment')} />
          </View>
        </View>
      </View>
      <View style={st.tabs} accessibilityRole="tablist">
        {TABS.map((t) => {
          const on = t.id === section;
          return (
            <Pressable key={t.id} onPress={() => go(t.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[st.tab, on && st.tabOn]}>
              <Text style={[st.tabText, small && { fontSize: 10 }, on && { color: palette.cyan }]} numberOfLines={2}>{t.label}</Text>
              {on ? <View style={st.tabMark} /> : null}
            </Pressable>
          );
        })}
      </View>
      {section === 'gear' && kit !== 'combat' ? <View style={{ padding: space.md, backgroundColor: palette.surface }}><SetGearTotals set={kit} footer={<SetGearUse set={kit} />} /></View> : null}
    </View>
  );
}

function Round({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  return <Pressable onPress={() => { haptic(); onPress(); }} accessibilityRole="button" accessibilityLabel={label} style={st.round}><Icon size={18} color={palette.text} /></Pressable>;
}

// ---------------------------------------------------------------- Gear

const LEFT = ['Weapon', 'Shield', 'Armour'];
const RIGHT = ['Helm', 'Ring', 'Boots'];

type Kit = 'combat' | SetGearId;
const KITS: { id: Kit; label: string }[] = [{ id: 'combat', label: 'Combat' }, { id: 'build', label: 'Builder' }, { id: 'tech', label: 'Tech' }, { id: 'train', label: 'Training' }];
const SET_LEFT: SetGearSlot[] = ['hand', 'offhand', 'body'];
const SET_RIGHT: SetGearSlot[] = ['head', 'ring', 'boots'];
const HAT = glyph('M2 18c3-2 17-2 20 0-3 3-17 3-20 0z M6 16.500L10 7c1-2.500 4-4 7-3-2 .5-2.500 1.500-2 3l3 9.500 M7.500 13c3 1.500 6 1.500 9 0');
const SET_ICON: Record<SetGearId, Record<SetGearSlot, SlotIcon>> = {
  build: { hand: (p) => <Sword {...p} />, offhand: (p) => <Wand {...p} />, body: (p) => <Shirt {...p} />, head: HAT, ring: (p) => <Gem {...p} />, boots: (p) => <Footprints {...p} /> },
  tech: { hand: (p) => <Scroll {...p} />, offhand: (p) => <PenTool {...p} />, body: (p) => <Shirt {...p} />, head: HAT, ring: (p) => <Gem {...p} />, boots: (p) => <Footprints {...p} /> },
  train: { hand: (p) => <Scroll {...p} />, offhand: (p) => <Watch {...p} />, body: (p) => <Shirt {...p} />, head: ICONS.Helm!, ring: (p) => <Gem {...p} />, boots: (p) => <Footprints {...p} /> },
};

/** Builder, Tech or Training gear in the same six places as combat gear. */
function SetGearCols({ set }: { set: SetGearId }) {
  const worn = useAppStore((s) => s.citadel.setGear);
  const [open, setOpen] = useState<SetGearSlot | null>(null);
  const small = useSmall();
  const col = (slots: SetGearSlot[]) => (
    <View style={{ gap: 8 }}>
      {slots.map((slot) => {
        const n = wornStars(worn, set, slot); const Icon = SET_ICON[set][slot]; const label = SET_GEAR[set].slots[slot].label;
        return (
          <View key={slot} style={{ alignItems: 'center', gap: 3, width: small ? 92 : 104 }}>
            <Pressable onPress={() => { haptic(); setOpen(slot); }} accessibilityRole="button" accessibilityLabel={`${label}: ${n ? `${n}★ ${pieceName(set, slot, n)}` : 'not entered'}`}
              style={({ pressed }) => [st.slot, small && { width: 66, height: 72 }, { borderColor: n ? palette.gold : palette.border, opacity: pressed ? 0.8 : 1 }]}>
              <View style={st.above}><Icon size={34} color={n ? '#F4E7C3' : palette.textMuted} strokeWidth={1.5} /></View>
              <View style={st.slotFoot}>{n ? <Stars n={n} /> : <Text style={st.slotName}>{label}</Text>}</View>
            </Pressable>
            {/* Room for two lines on every slot, so both columns line up. */}
            <View style={{ minHeight: 26 }}>{n ? <Text style={st.pieceName} numberOfLines={3}>{pieceName(set, slot, n)}</Text> : null}</View>
          </View>
        );
      })}
    </View>
  );
  return (
    <>
      <View style={[st.gearCols, { paddingHorizontal: 4 }]}>{col(SET_LEFT)}{col(SET_RIGHT)}</View>
      <SetGearSheet set={set} slot={open} onClose={() => setOpen(null)} />
    </>
  );
}

function GearScene({ onPiece, kit, setKit }: { onPiece: (key: string) => void; kit: Kit; setKit: (k: Kit) => void }) {
  const col = (items: string[]) => <View style={{ gap: 10 }}>{items.map((i) => <Slot key={i} p={PIECE_BY_KEY[`gear.Gear.${i}`]!} label={i} onPress={onPiece} />)}</View>;
  return (
    <Backdrop source={HALL} position={{ left: '70%', top: '50%' }} glow="#F0A43A">
      {kit === 'combat' ? <View style={st.gearCols}>{col(LEFT)}{col(RIGHT)}</View> : <SetGearCols key={kit} set={kit} />}
      <View style={[st.sets, { paddingBottom: 8 }]} accessibilityRole="tablist">
        {KITS.map((k) => (
          <HexTab key={k.id} on={k.id === kit} onPress={() => setKit(k.id)}><Text style={[st.setText, st.above, { color: k.id === kit ? '#fff' : palette.text }]} numberOfLines={1}>{k.label}</Text></HexTab>
        ))}
      </View>
    </Backdrop>
  );
}

function Slot({ p, label: item, onPress }: { p: Piece; label: string; onPress: (key: string) => void }) {
  const small = useSmall();
  const e = useEquip();
  const plan = useActivePlan();
  const inv = useAppStore((s) => s.armouryInventory);
  const lv = e.levels?.[p.key]; const stars = e.stars?.[p.key];
  const ready = lv !== undefined && affordability(p, e, inv ?? {}, plan).status === 'ready';
  const { icon, tone } = artFor(p);
  const troop = troopOf(p);
  const Icon = (p.kind === 'rune' && troop ? TROOP_ICON[troop] : undefined) ?? ICONS[p.item] ?? icon;
  return (
    <View style={{ alignItems: 'center', gap: 3 }}>
    <Pressable onPress={() => { haptic(); onPress(p.key); }} accessibilityRole="button" accessibilityLabel={`${p.name}: ${lv === undefined ? 'not entered' : `level ${lv}`}${stars ? `, ${stars} stars` : ''}${ready ? ', you have the materials for the next level' : ''}${troop ? `. ${troop === 'Troop' ? 'All troops' : troop}${p.kind === 'gear' ? ' ATK' : ''}` : ''}`}
      style={({ pressed }) => [st.slot, small && { width: 66, height: 72 }, { borderColor: lv === undefined ? palette.border : tone, opacity: pressed ? 0.8 : 1 }]}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs><RadialGradient id={`ls${item}`} cx="50%" cy="50%" r="60%"><Stop offset="0" stopColor={tone} stopOpacity={lv === undefined ? 0.08 : 0.5} /><Stop offset="1" stopColor="#05080F" stopOpacity="0" /></RadialGradient></Defs>
        <Rect width="100" height="100" fill={`url(#ls${item})`} />
      </Svg>
      <View style={st.above}><Icon size={34} color={lv === undefined ? palette.textMuted : '#F4E7C3'} strokeWidth={1.5} /></View>
      <Text style={st.level} noTranslate>{lv === undefined ? '' : `+${lv}`}</Text>
      <View style={st.slotFoot}>{lv === undefined ? <Text style={st.slotName}>{item}</Text> : <Stars n={stars} />}</View>
      {ready ? <View style={st.ready}><ArrowUp size={12} color="#04130A" strokeWidth={3} /></View> : null}
    </Pressable>
    {troop ? <TroopTag troop={troop} atk={p.kind !== 'rune'} /> : null}
    </View>
  );
}

// ---------------------------------------------------------------- Runes, totems and holystones: one set at a time

const SCENES: Record<Exclude<EquipKind, 'gear'>, { source: number; position: { left: `${number}%`; top: `${number}%` }; glow: string }> = {
  rune: { source: GATE, position: { left: '76%', top: '50%' }, glow: '#F0672B' },
  totem: { source: FOREST, position: { left: '22%', top: '50%' }, glow: '#35D6E6' },
  holystone: { source: CRYSTAL, position: { left: '88%', top: '50%' }, glow: '#B26BFF' },
};

/** Rune sets belong to a gear slot, so their buttons show that slot. */
function SetIcon({ item, color }: { item: string; color: string }) {
  const Icon = ICONS[item] ?? artFor(PIECE_BY_KEY[`gear.Gear.${item}`]!).icon;
  return <View style={st.above}><Icon size={20} color={color} strokeWidth={1.8} /></View>;
}

function HexTab({ on, dim, label, onPress, children }: { on: boolean; dim?: boolean; label?: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable onPress={() => { haptic(); onPress(); }} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label} style={st.setBtn}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} viewBox="0 0 100 40" preserveAspectRatio="none">
        <Polygon points="10,1 90,1 99,20 90,39 10,39 1,20" fill={on ? '#2C6E92' : '#1A2438'} fillOpacity={dim && !on ? 0.7 : 0.95} stroke={on ? palette.cyan : '#46566F'} strokeWidth="1.2" />
      </Svg>
      {children}
    </Pressable>
  );
}

function SetScene({ kind, onPiece }: { kind: Exclude<EquipKind, 'gear'>; onPiece: (key: string) => void }) {
  const groups = groupsOf(kind);
  const [group, setGroup] = useState(groups[0]!);
  const e = useEquip();
  const pieces = piecesOf(kind).filter((p) => p.group === group);
  return (
    <Backdrop {...SCENES[kind]}>
      <View style={st.setSlots}>
        {pieces.map((p, i) => <View key={p.key} style={{ marginTop: pieces.length === 4 ? (i === 0 || i === 3 ? 0 : 44) : i === 1 ? 44 : 0 }}><Slot p={p} label={p.short} onPress={onPiece} /></View>)}
      </View>
      <View style={st.sets} accessibilityRole="tablist">
        {groups.map((g, gi) => {
          const on = g === group;
          const any = piecesOf(kind).some((p) => p.group === g && e.levels?.[p.key] !== undefined);
          return (
            <HexTab key={g} on={on} dim={!any} label={kind === 'rune' ? `${SLOTS[gi]} runes` : g} onPress={() => setGroup(g)}>
              {kind === 'rune' ? <SetIcon item={SLOTS[gi]!} color={on ? '#fff' : any ? palette.text : palette.textSecondary} /> : <Text style={[st.setText, st.above, { color: on ? '#fff' : any ? palette.text : palette.textSecondary }]} numberOfLines={1}>{g.replace(/^Set /, '')}</Text>}
            </HexTab>
          );
        })}
      </View>
    </Backdrop>
  );
}

/** Art behind the slots, darkened at the edges so the slots stay readable. */
function Backdrop({ source, position, glow, children }: { source: number; position: { left: `${number}%`; top: `${number}%` }; glow: string; children: ReactNode }) {
  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={position} accessible={false} />
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="lbSide" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#05080F" stopOpacity="0.85" /><Stop offset="0.32" stopColor="#05080F" stopOpacity="0.1" /><Stop offset="0.68" stopColor="#05080F" stopOpacity="0.1" /><Stop offset="1" stopColor="#05080F" stopOpacity="0.85" /></LinearGradient>
          <LinearGradient id="lbDown" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#05080F" stopOpacity="0.7" /><Stop offset="0.25" stopColor="#05080F" stopOpacity="0" /><Stop offset="0.72" stopColor="#05080F" stopOpacity="0" /><Stop offset="1" stopColor="#05080F" stopOpacity="0.95" /></LinearGradient>
          <RadialGradient id="lbGlow" cx="50%" cy="95%" r="45%"><Stop offset="0" stopColor={glow} stopOpacity="0.45" /><Stop offset="1" stopColor={glow} stopOpacity="0" /></RadialGradient>
        </Defs>
        <Rect width="100" height="100" fill="url(#lbSide)" /><Rect width="100" height="100" fill="url(#lbDown)" /><Rect width="100" height="100" fill="url(#lbGlow)" />
        <Ellipse cx="50" cy="95" rx="36" ry="3.6" fill="none" stroke={glow} strokeOpacity="0.8" strokeWidth="0.5" strokeDasharray="6 1.6" />
        <Ellipse cx="50" cy="95" rx="29" ry="2.7" fill="none" stroke={glow} strokeOpacity="0.5" strokeWidth="0.35" />
      </Svg>
      {children}
    </View>
  );
}

// ---------------------------------------------------------------- Draconic Stones

/** Whose ATK a stone raises, as a small symbol on its corner. */
function TroopBadge({ stat }: { stat: string }) {
  const troop = stat.split(' ')[0]!;
  const Icon = TROOP_ICON[troop]; const tone = troopTone(troop);
  return Icon ? <View style={[st.badge, { borderColor: tone }]}><Icon size={14} color={tone} strokeWidth={2} /></View> : null;
}

/** Clockwise from the top right, as on the in-game wheel. */
const WHEEL: { id: string; icon: LucideIcon }[] = [
  { id: 'frigid', icon: Snowflake }, { id: 'fiery', icon: Flame }, { id: 'lightning', icon: Zap }, { id: 'hurricane', icon: Wind },
  { id: 'meteor', icon: Cloudy }, { id: 'hydro', icon: Droplet }, { id: 'nature', icon: Leaf }, { id: 'wild', icon: Trees },
];
const QUALITY_TONE = DRACONIC_QUALITY_COLOR;
const WHEEL_SIZE = 300;
const STONE = 66;
const HEX = '50,2 92,26 92,74 50,98 8,74 8,26';

function DraconicScene() {
  const data = useAppStore((s) => s.draconicStones);
  const update = useAppStore((s) => s.updateDraconicStones);
  const [open, setOpen] = useState<string | null>(null);
  const small = useSmall();
  const slot = DRACONIC_SLOTS.find((s) => s.id === open);
  const c = WHEEL_SIZE / 2; const r = c - STONE / 2 + 4;
  return (
    <Backdrop source={NIGHT} position={{ left: '30%', top: '50%' }} glow="#35D6E6">
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 44 }}>
        <View style={{ width: WHEEL_SIZE, height: WHEEL_SIZE, transform: [{ scale: small ? 0.88 : 1 }] }}>
          <Svg width={WHEEL_SIZE} height={WHEEL_SIZE} viewBox="0 0 300 300" style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="lwStone" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#5A6C86" /><Stop offset="0.5" stopColor="#2B3850" /><Stop offset="1" stopColor="#18202F" /></LinearGradient>
              <LinearGradient id="lwGold" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#F3D58A" /><Stop offset="1" stopColor="#8A6426" /></LinearGradient>
            </Defs>
            <Circle cx="150" cy="150" r="148" fill="url(#lwStone)" fillOpacity="0.92" stroke="url(#lwGold)" strokeWidth="3" />
            <Circle cx="150" cy="150" r="140" fill="none" stroke="#0C1320" strokeWidth="2" />
            {Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <G key={i}><Line x1={150 + 74 * Math.cos(a)} y1={150 + 74 * Math.sin(a)} x2={150 + 139 * Math.cos(a)} y2={150 + 139 * Math.sin(a)} stroke="#0C1320" strokeWidth="2.5" /><Path d={`M${150 + 139 * Math.cos(a - 0.09)} ${150 + 139 * Math.sin(a - 0.09)} L${150 + 122 * Math.cos(a)} ${150 + 122 * Math.sin(a)} L${150 + 139 * Math.cos(a + 0.09)} ${150 + 139 * Math.sin(a + 0.09)} Z`} fill="url(#lwGold)" /></G>; })}
            <Circle cx="150" cy="150" r="72" fill="#0B111D" stroke="url(#lwGold)" strokeWidth="3" />
            <Circle cx="150" cy="150" r="64" fill="none" stroke="#35D6E6" strokeOpacity="0.9" strokeWidth="4" strokeDasharray="42 8.27" />
          </Svg>
          <Image source={DRAGON} style={{ position: 'absolute', left: c - 58, top: c - 58, width: 116, height: 116, borderRadius: 58 }} contentFit="cover" contentPosition={{ left: '72%', top: '30%' }} accessible={false} />
          {WHEEL.map((w, i) => {
            const s = DRACONIC_SLOTS.find((x) => x.id === w.id)!;
            const d = data?.[w.id];
            const a = -Math.PI / 2 + Math.PI / 8 + (i * Math.PI) / 4;
            const tone = d?.q ? QUALITY_TONE[d.q] : undefined;
            const known = !!d && (d.q !== undefined || d.lv !== undefined || d.st !== undefined);
            return (
              <Pressable key={w.id} onPress={() => { haptic(); setOpen(w.id); }} accessibilityRole="button" accessibilityLabel={`${s.name} stone: ${known ? [d.q, d.lv !== undefined ? `level ${d.lv}` : '', d.st ? `${d.st} stars` : '', s.stats[0]].filter(Boolean).join(', ') : 'not entered'}`}
                style={({ pressed }) => ({ position: 'absolute', left: c + r * Math.cos(a) - STONE / 2, top: c + r * Math.sin(a) - STONE / 2, width: STONE, height: STONE, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
                <Svg width={STONE} height={STONE} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
                  <Defs><LinearGradient id={`lh${w.id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={tone ?? '#26324A'} stopOpacity="0.95" /><Stop offset="1" stopColor={tone ?? '#141C2B'} stopOpacity={tone ? 0.35 : 1} /></LinearGradient></Defs>
                  <Polygon points={HEX} fill="#0A101B" stroke={tone ?? palette.border} strokeOpacity="0.35" strokeWidth="6" />
                  <Polygon points={HEX} fill={`url(#lh${w.id})`} stroke={tone ?? '#52617C'} strokeWidth="2.5" />
                  <Path d="M50 2 L92 26 L78 34 L50 18 L22 34 L8 26 Z" fill="#fff" fillOpacity={tone ? 0.28 : 0.06} />
                </Svg>
                <View style={st.above}>{known ? <w.icon size={26} color="#fff" strokeWidth={2} /> : <Plus size={18} color={palette.textSecondary} />}</View>
                {known ? null : <Text style={[st.slotName, st.above, { fontSize: 10 }]}>{s.name}</Text>}
                {known ? <TroopBadge stat={s.stats[0]} /> : null}
                {d?.lv !== undefined ? <Text style={[st.level, { left: 2, top: -2 }]} noTranslate>{`+${d.lv}`}</Text> : null}
                {d?.st ? <View style={{ position: 'absolute', bottom: -2, left: -8, right: -8 }}><Stars n={d.st} size={12} /></View> : null}
              </Pressable>
            );
          })}
        </View>
      </View>
      <BottomSheet visible={!!slot} onClose={() => setOpen(null)} title={slot ? `${slot.name} stone` : ''}>
        {slot ? <SlotCard slot={slot} entry={data?.[slot.id]} onChange={(patch) => update((x) => setSlot(x, slot.id, patch))} /> : null}
      </BottomSheet>
    </Backdrop>
  );
}

const st = StyleSheet.create({
  frame: { width: '100%', maxWidth: 560, alignSelf: 'center', marginTop: space.sm, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: palette.goldLine, backgroundColor: palette.bg },
  titleRow: { position: 'absolute', top: 10, left: 0, right: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { backgroundColor: 'rgba(10,18,40,0.9)', borderWidth: 1, borderLeftWidth: 0, borderColor: palette.goldLine, borderTopRightRadius: 20, borderBottomRightRadius: 4, paddingLeft: 14, paddingRight: 26, paddingVertical: 7 },
  titleText: { fontFamily: 'Cinzel_700Bold', fontSize: 17, color: '#F6E3AE', textTransform: 'uppercase' },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(16,28,56,0.9)', borderWidth: 1, borderColor: palette.goldLine },
  gearCols: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingTop: 40 },
  slot: { width: 78, height: 78, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(5,8,15,0.78)', borderWidth: 1.5, borderRadius: 4, paddingBottom: 6 },
  /** Keeps icons and labels in front of the drawn shape behind them. */
  above: { zIndex: 1 },
  level: { zIndex: 1, position: 'absolute', top: 2, left: 5, color: '#FFD36B', fontWeight: '800', fontSize: 14, textShadowColor: '#000', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } },
  slotFoot: { position: 'absolute', bottom: 4, left: 0, right: 0, alignItems: 'center' },
  pieceName: { fontSize: 11, lineHeight: 13, color: palette.text, fontWeight: '600', textAlign: 'center', backgroundColor: 'rgba(5,8,15,0.8)', borderRadius: 4, paddingHorizontal: 4, overflow: 'hidden' },
  slotName: { fontSize: 11, color: palette.textSecondary, fontWeight: '600' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 3, borderWidth: 1, borderRadius: 4, paddingHorizontal: 4, paddingVertical: 1, backgroundColor: 'rgba(5,8,15,0.85)' },
  tagText: { fontSize: 11, fontWeight: '700' },
  badge: { zIndex: 1, position: 'absolute', top: 0, right: -3, width: 22, height: 22, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#070C16' },
  ready: { position: 'absolute', top: -7, right: -7, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.success },
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 1, borderRightWidth: StyleSheet.hairlineWidth, borderColor: palette.border },
  tabOn: { backgroundColor: 'rgba(56,189,248,0.14)' },
  tabText: { fontSize: 11, fontWeight: '700', textAlign: 'center', color: palette.textSecondary },
  tabMark: { position: 'absolute', bottom: -4, width: 8, height: 8, backgroundColor: palette.cyan, transform: [{ rotate: '45deg' }] },
  setSlots: { flex: 1, flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center', paddingTop: 40, paddingHorizontal: 4 },
  sets: { flexDirection: 'row', gap: 3, paddingHorizontal: 6, paddingBottom: 14 },
  setBtn: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center' },
  setText: { fontSize: 12, fontWeight: '700' },
});
