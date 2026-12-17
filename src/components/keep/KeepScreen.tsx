/** The Royal Keep: the My Castle home. Desktop: banner + overview across, then a 65/35 split. Phone: one column. */
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { ChevronDown, ChevronRight } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Award, BarChart3, BookOpen, Building2, Castle, Crown, Map, ScrollText, Share2, Shield, Target } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { palette, radius, space, type } from '@/theme';
import { Button } from '@/components/ui';
import { normaliseLayout, orderGoals } from '@/lib/homeLayout';
import { useGoalRows } from '@/components/domain/GoalsCard';
import { AvatarPicker } from '@/components/domain/ProfileAvatar';
import { CastleBanner } from './CastleBanner';
import { KeepIdentity, KeepProfileEditor, useDisplayName } from './KeepIdentity';
import { KeepDistricts, KeepOverview } from './KeepOverview';
import { BuildingDirectory, RoadToNextCastle } from './KeepBuildings';
import { RoyalCouncil } from './RoyalCouncil';
import { RoyalCourt } from './RoyalCourt';
import { EquipmentOverview, ResearchOverview } from './KeepSummaries';
import { KingdomStatistics, RoyalChronicle, TrophyRoom } from './KeepLegacy';
import { KeepShare } from './KeepShare';
import { useCitadelLevel, useKeep } from './useKeepData';

/** Sections that start folded on phones; `keep.folded` lists the sections the player flipped from their default. */
const START_FOLDED = ['architect', 'research', 'equipment', 'stats', 'share'];
function Panel({ id, title, icon: Icon, children, foldable, subtitle }: { id: string; title: string; icon: LucideIcon; children: ReactNode; foldable: boolean; subtitle?: string }) {
  const folded = START_FOLDED.includes(id) !== useKeep().folded.includes(id);
  const setKeep = useAppStore((s) => s.setKeep);
  const toggle = () => { const f = useAppStore.getState().keep?.folded ?? []; setKeep({ folded: f.includes(id) ? f.filter((x) => x !== id) : [...f, id] }); };
  const open = !foldable || !folded;
  return (
    <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, padding: space.md, gap: space.sm }}>
      <Pressable disabled={!foldable} onPress={toggle} accessibilityRole={foldable ? 'button' : 'header'} accessibilityState={foldable ? { expanded: open } : undefined}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 32 }}>
        <Icon size={18} color={palette.gold} />
        <View style={{ flex: 1 }}>
          <Text style={[type.heading, { color: palette.gold }]}>{title}</Text>
          {subtitle ? <Text style={type.caption}>{subtitle}</Text> : null}
        </View>
        {foldable ? (open ? <ChevronDown size={18} color={palette.textSecondary} /> : <ChevronRight size={18} color={palette.textSecondary} />) : null}
      </Pressable>
      {open ? children : null}
    </View>
  );
}

/** Current priority: the primary goal (shared with Home) or the next sensible step. */
function CurrentPriority() {
  const rows = useGoalRows();
  const layout = normaliseLayout(useAppStore((s) => s.homeLayout));
  const g = orderGoals(rows, layout).find((x) => x.key === layout.primaryGoal) ?? null;
  const citadel = useCitadelLevel();
  if (!g) {
    return (
      <View style={{ padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.goldLine, backgroundColor: palette.surface, gap: 4 }}>
        <Text style={[type.caption, { color: palette.gold, fontWeight: '700', letterSpacing: 1 }]}>CURRENT PRIORITY</Text>
        <Text style={type.body}>{citadel === null ? 'Enter your Citadel level to plan your next castle.' : 'No primary objective pinned. Pin one in the Royal Council.'}</Text>
        {citadel === null ? <View style={{ marginTop: 4 }}><Button compact label="Set Citadel level" onPress={() => router.push('/tools/citadel')} /></View> : null}
      </View>
    );
  }
  return (
    <Pressable onPress={() => router.push(g.href)} accessibilityRole="link" style={{ padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.goldLine, backgroundColor: palette.surface, gap: 4 }}>
      <Text style={[type.caption, { color: palette.gold, fontWeight: '700', letterSpacing: 1 }]}>CURRENT PRIORITY</Text>
      <Text style={type.heading}>{g.title}</Text>
      <Text style={type.caption}>{g.detail}</Text>
    </Pressable>
  );
}

/** Optional four-step setup: only the steps still missing, every one skippable, gone once done or skipped. */
function KeepSetup({ onEdit }: { onEdit: () => void }) {
  const keep = useKeep();
  const setKeep = useAppStore((s) => s.setKeep);
  const name = useDisplayName();
  const lord = useAppStore((s) => s.realm.lordName);
  const citadel = useCitadelLevel();
  const avatar = useAppStore((s) => s.avatarHero);
  const goals = useGoalRows();
  const [pick, setPick] = useState(false);
  if (keep.setupDone) return null;
  const steps = [
    !lord && /^Profile \d+$/.test(name) ? { k: 'name', label: 'Name your kingdom profile', go: onEdit } : null,
    citadel === null ? { k: 'citadel', label: 'Enter your Citadel level', go: onEdit } : null,
    !avatar ? { k: 'hero', label: 'Choose your favourite hero', go: () => setPick(true) } : null,
    !goals.length ? { k: 'goal', label: 'Choose a first development goal', go: () => router.push('/tools/citadel') } : null,
  ].filter((x): x is { k: string; label: string; go: () => void } => !!x);
  if (!steps.length) return null;
  return (
    <View style={{ padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.cyan, backgroundColor: palette.surface, gap: space.sm }}>
      <Text style={type.heading}>Make the Keep yours</Text>
      <Text style={type.caption}>All optional. Even just your Citadel level unlocks your castle and the road to the next one.</Text>
      {steps.map((s, i) => (
        <Pressable key={s.k} onPress={s.go} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 40 }}>
          <Text style={[type.caption, { width: 18 }]}>{i + 1}</Text>
          <Text style={[type.body, { flex: 1, color: palette.cyan }]}>{s.label}</Text>
          <ChevronRight size={16} color={palette.cyan} />
        </Pressable>
      ))}
      <Pressable onPress={() => setKeep({ setupDone: true })} accessibilityRole="button" style={{ alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center' }}>
        <Text style={[type.caption, { color: palette.textSecondary }]}>Skip for now</Text>
      </Pressable>
      <AvatarPicker visible={pick} onClose={() => setPick(false)} />
    </View>
  );
}

export function KeepScreen() {
  const { width } = useWindowDimensions();
  const [contentW, setW] = useState(0);
  const cw = contentW || width;
  const wide = cw >= 980;
  const phone = cw < 640;
  const [edit, setEdit] = useState(false);
  const fold = !wide;
  const main = (
    <>
      <Panel id="districts" title="Kingdom Districts" icon={Map} foldable={fold} subtitle="Each opens the tool for that part of your kingdom"><KeepDistricts cols={phone ? 2 : 3} /></Panel>
      <Panel id="road" title="The Road to Your Next Castle" icon={Castle} foldable={fold}><RoadToNextCastle /></Panel>
      {wide ? null : <Panel id="council" title="The Royal Council" icon={Target} foldable={fold} subtitle="Your development goals"><RoyalCouncil limit={3} /></Panel>}
      <Panel id="architect" title="The Royal Architect" icon={Building2} foldable={fold} subtitle="Every building, its target and next upgrade"><BuildingDirectory limit={wide ? 12 : 6} /></Panel>
      <Panel id="research" title="Research" icon={BookOpen} foldable={fold}><ResearchOverview /></Panel>
      <Panel id="equipment" title="Equipment" icon={Shield} foldable={fold}><EquipmentOverview /></Panel>
      {wide ? <Panel id="stats" title="Kingdom Statistics" icon={BarChart3} foldable={false}><KingdomStatistics /></Panel> : null}
    </>
  );
  const side = (
    <>
      {wide ? <CurrentPriority /> : null}
      {wide ? <Panel id="council" title="The Royal Council" icon={Target} foldable={false} subtitle="Your development goals"><RoyalCouncil limit={4} /></Panel> : null}
      <Panel id="court" title="The Royal Court" icon={Crown} foldable={fold}><RoyalCourt wide={wide} /></Panel>
      <Panel id="trophies" title="Kingdom Achievements" icon={Award} foldable={fold}><TrophyRoom preview /></Panel>
      <Panel id="chronicle" title="The Royal Chronicle" icon={ScrollText} foldable={fold}><RoyalChronicle /></Panel>
      {wide ? null : <Panel id="stats" title="Kingdom Statistics" icon={BarChart3} foldable={fold}><KingdomStatistics /></Panel>}
      <Panel id="share" title="Share your kingdom" icon={Share2} foldable={fold}><KeepShare /></Panel>
    </>
  );
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ gap: space.md }}>
      <CastleBanner><KeepIdentity compact={phone} onEdit={() => setEdit(true)} /></CastleBanner>
      <KeepProfileEditor visible={edit} onClose={() => setEdit(false)} />
      {wide ? null : <CurrentPriority />}
      <KeepSetup onEdit={() => setEdit(true)} />
      <KeepOverview cols={wide ? 4 : phone ? 2 : 4} />
      {wide ? (
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
          <View style={{ flex: 65, minWidth: 0, gap: space.md }}>{main}</View>
          <View style={{ flex: 35, minWidth: 300, gap: space.md }}>{side}</View>
        </View>
      ) : (
        <View style={{ gap: space.md }}>{main}{side}</View>
      )}
    </View>
  );
}
