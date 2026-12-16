/**
 * Royal Armoury artwork registry. Every picture here is drawn in code (original vector shapes plus the app's
 * existing lucide icons), so it works offline, adds no image weight and never references a missing file.
 * To use real artwork later, add an image to ART_IMAGES under the piece's art id; PieceArt uses it when present.
 */
import { memo } from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import {
  Bird, Crown, Dog, Droplet, Flame, Footprints, Gem, HardHat, HelpCircle, Infinity as InfinityIcon, PawPrint, Shield, Shirt, Sparkles, Sword, Swords, Target, type LucideIcon,
} from 'lucide-react-native';
import { palette, troopColors } from '@/theme';
import type { EquipKind, Piece } from '@/lib/armoury';

/** Optional bitmap artwork by art id (e.g. "gear.Weapon", "totem.Bear"). Empty until real art is supplied. */
export const ART_IMAGES: Partial<Record<string, ImageSourcePropType>> = {};

const TROOP_TONE: Record<string, string> = { Infantry: troopColors.Infantry, Archer: troopColors.Archer, Cavalry: troopColors.Cavalry };
const HOLY_TONE: Record<string, string> = { Strength: '#F87171', Eternal: '#60A5FA', Life: '#4ADE80' };

interface ArtDef { icon: LucideIcon; tone: string }
const GEAR_ICON: Record<string, LucideIcon> = { Weapon: Sword, Shield, Armour: Shirt, Helm: HardHat, Ring: Gem, Boots: Footprints };
const TOTEM_ICON: Record<string, LucideIcon> = { Bear: PawPrint, Eagle: Bird, Wolf: Dog };
const HOLY_ICON: Record<string, LucideIcon> = { Strength: Flame, Eternal: InfinityIcon, Life: Droplet };
const RUNE_ICON: Record<string, LucideIcon> = { Infantry: Shield, Archer: Target, Cavalry: Swords, Troop: Crown };

/** Icon and colour for a piece. Gear is tinted by the troop that gets its ATK. */
export function artFor(p: Pick<Piece, 'kind' | 'item' | 'short' | 'attack'>): ArtDef {
  if (p.kind === 'gear') return { icon: GEAR_ICON[p.item] ?? HelpCircle, tone: TROOP_TONE[p.attack ?? ''] ?? palette.gold };
  if (p.kind === 'rune') return { icon: RUNE_ICON[p.short] ?? Gem, tone: TROOP_TONE[p.short] ?? palette.amethyst };
  if (p.kind === 'totem') return { icon: TOTEM_ICON[p.item] ?? PawPrint, tone: TOTEM_TONE[p.item] ?? palette.gold };
  return { icon: HOLY_ICON[p.item] ?? Sparkles, tone: HOLY_TONE[p.item] ?? palette.amethyst };
}
const TOTEM_TONE: Record<string, string> = { Bear: troopColors.Infantry, Eagle: troopColors.Archer, Wolf: troopColors.Cavalry };

export const KIND_ICON: Record<EquipKind, LucideIcon> = { gear: Shield, rune: Gem, totem: PawPrint, holystone: Sparkles };
export const KIND_TONE: Record<EquipKind, string> = { gear: palette.gold, rune: palette.amethyst, totem: '#F59E0B', holystone: '#5EEAD4' };

/** Frame outline per equipment family: gear plate, rune lozenge, totem medallion, holystone crystal. */
function Frame({ kind, tone, id, dim }: { kind: EquipKind; tone: string; id: string; dim: boolean }) {
  const stroke = dim ? palette.border : palette.goldLine;
  const fill = `url(#${id})`;
  if (kind === 'rune') return <G><Polygon points="50,3 97,50 50,97 3,50" fill={fill} stroke={stroke} strokeWidth="2" /><Polygon points="50,12 88,50 50,88 12,50" fill="none" stroke={tone} strokeOpacity="0.35" strokeWidth="1" /></G>;
  if (kind === 'totem') return <G><Circle cx="50" cy="50" r="46" fill={fill} stroke={stroke} strokeWidth="2" /><Circle cx="50" cy="50" r="38" fill="none" stroke={tone} strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 4" /></G>;
  if (kind === 'holystone') return <G><Polygon points="50,3 90,26 90,74 50,97 10,74 10,26" fill={fill} stroke={stroke} strokeWidth="2" /><Path d="M50 3 L50 97 M10 26 L90 74 M90 26 L10 74" stroke={tone} strokeOpacity="0.18" strokeWidth="1" /></G>;
  return <G><Rect x="4" y="4" width="92" height="92" rx="14" fill={fill} stroke={stroke} strokeWidth="2" /><Rect x="11" y="11" width="78" height="78" rx="9" fill="none" stroke={tone} strokeOpacity="0.35" strokeWidth="1" /></G>;
}

/** A piece in its frame. `dim` greys it out (e.g. not yet entered); the icon still shows so the slot is recognisable. */
export const PieceArt = memo(function PieceArt({ piece, size = 56, dim = false }: { piece: Pick<Piece, 'key' | 'kind' | 'item' | 'short' | 'attack'>; size?: number; dim?: boolean }) {
  const { icon: Icon, tone } = artFor(piece);
  const img = ART_IMAGES[`${piece.kind}.${piece.item}`];
  const id = `a${piece.key.replace(/[^A-Za-z0-9]/g, '')}${dim ? 'd' : ''}`;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessible={false}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="38%" r="70%">
            <Stop offset="0" stopColor={dim ? palette.border : tone} stopOpacity={dim ? 0.35 : 0.42} />
            <Stop offset="1" stopColor={palette.bg} stopOpacity="1" />
          </RadialGradient>
        </Defs>
        <Frame kind={piece.kind} tone={tone} id={id} dim={dim} />
      </Svg>
      {img ? <Image source={img} style={{ width: size * 0.62, height: size * 0.62 }} resizeMode="contain" /> : <Icon size={size * 0.4} color={dim ? palette.textMuted : tone} strokeWidth={1.6} />}
    </View>
  );
});

/** Category emblem used on the overview cards and navigation. */
export function KindEmblem({ kind, size = 44 }: { kind: EquipKind; size?: number }) {
  const Icon = KIND_ICON[kind]; const tone = KIND_TONE[kind];
  return <PieceArtShape kind={kind} tone={tone} size={size}><Icon size={size * 0.42} color={tone} strokeWidth={1.7} /></PieceArtShape>;
}
function PieceArtShape({ kind, tone, size, children }: { kind: EquipKind; tone: string; size: number; children: React.ReactNode }) {
  const id = `k${kind}`;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Defs><RadialGradient id={id} cx="50%" cy="38%" r="70%"><Stop offset="0" stopColor={tone} stopOpacity="0.4" /><Stop offset="1" stopColor={palette.bg} stopOpacity="1" /></RadialGradient></Defs>
        <Frame kind={kind} tone={tone} id={id} dim={false} />
      </Svg>
      {children}
    </View>
  );
}

/** Armoury banner: weapon racks and arches in silhouette. Decorative only. */
export function ArmouryBanner({ height = 96 }: { height?: number }) {
  return (
    <Svg width="100%" height={height} viewBox="0 0 400 96" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', top: 0, left: 0 }} accessible={false}>
      <Defs>
        <LinearGradient id="armBg" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#1E1538" /><Stop offset="0.6" stopColor="#121B2F" /><Stop offset="1" stopColor="#0A0F1C" /></LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="400" height="96" fill="url(#armBg)" />
      {[0, 1, 2, 3, 4, 5].map((i) => <Path key={i} d={`M${230 + i * 30} 96 L${230 + i * 30} 40 Q${245 + i * 30} 18 ${260 + i * 30} 40 L${260 + i * 30} 96`} fill="none" stroke={palette.amethyst} strokeOpacity="0.18" strokeWidth="1.2" />)}
      {[0, 1, 2, 3].map((i) => <G key={i} opacity="0.22"><Path d={`M${300 + i * 22} 88 L${300 + i * 22} 30`} stroke={palette.gold} strokeWidth="1.4" /><Path d={`M${294 + i * 22} 36 L${306 + i * 22} 36`} stroke={palette.gold} strokeWidth="1.4" /></G>)}
      <Path d="M0 95 L400 95" stroke={palette.goldLine} strokeWidth="1" />
    </Svg>
  );
}

/** Stars as filled/empty glyphs with an accessible label; only shown when the player has entered stars. */
export function starText(st?: number) { return st === undefined ? '' : `${st}★`; }
