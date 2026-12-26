/** The Royal Keep: the My Castle home. Desktop: banner + overview across, then a 65/35 split. Phone: one column. */
import { perProfile } from '@/components/perProfile';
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
import { CastleBanner } from './CastleBanner';
import { KeepIdentity, KeepProfileEditor } from './KeepIdentity';
import { KeepDistricts, KeepOverview } from './KeepOverview';
import { RoadToNextCastle } from './KeepBuildings';
import { CastleEvolutionButton } from './CastleEvolution';
import { RoyalCouncil } from './RoyalCouncil';
import { RoyalCourt } from './RoyalCourt';
import { KingdomStatistics, RoyalChronicle, TrophyRoom } from './KeepLegacy';
import { KeepShare } from './KeepShare';
import { useCitadelLevel, useKeep } from './useKeepData';

/** Sections that start folded on phones; `keep.folded` lists the sections the player flipped from their default. */
const START_FOLDED = ['legacy'];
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
        <Text style={[type.caption, { color: palette.gold, fontWeight: '700', letterSpacing: 1 }]}>PRIMARY GOAL</Text>
        <Text style={type.body}>{citadel === null ? 'No Citadel level yet. Goals and the road to your next castle appear once it is set.' : 'No primary goal pinned yet. Choose one below.'}</Text>
      </View>
    );
  }
  return (
    <Pressable onPress={() => router.push(g.href)} accessibilityRole="link" style={{ padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.goldLine, backgroundColor: palette.surface, gap: 4 }}>
      <Text style={[type.caption, { color: palette.gold, fontWeight: '700', letterSpacing: 1 }]}>PRIMARY GOAL</Text>
      <Text style={type.heading}>{g.title}</Text>
      <Text style={type.caption}>{g.detail}</Text>
    </Pressable>
  );
}

/** One compact invitation for a profile without a Citadel level. Dismissible; disappears once the level is set. */
function KeepInvite() {
  const keep = useKeep();
  const setKeep = useAppStore((s) => s.setKeep);
  const citadel = useCitadelLevel();
  if (citadel !== null || keep.setupDone) return null;
  return (
    <View style={{ padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.cyanLine, backgroundColor: palette.surface, gap: space.sm }}>
      <Text style={type.body}>Set your Citadel level to see your next upgrade.</Text>
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        <Button compact label="Set Citadel level" onPress={() => router.push('/tools/citadel')} />
        <Button compact variant="ghost" label="Explore first" onPress={() => setKeep({ setupDone: true })} />
      </View>
    </View>
  );
}

/** Current Development: the primary goal, the next steps towards it, and the goals list behind one toggle. */
function CurrentDevelopment({ wide }: { wide: boolean }) {
  const [manage, setManage] = useState(false);
  const citadel = useCitadelLevel();
  return (
    <View style={{ gap: space.md }}>
      <CurrentPriority />
      {citadel !== null ? <RoadToNextCastle /> : null}
      <Pressable onPress={() => setManage(!manage)} accessibilityRole="button" accessibilityState={{ expanded: manage }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40 }}>
        {manage ? <ChevronDown size={16} color={palette.cyan} /> : <ChevronRight size={16} color={palette.cyan} />}
        <Text style={[type.body, { color: palette.cyan }]}>{manage ? 'Hide goals' : 'Choose, pin and reorder goals'}</Text>
      </Pressable>
      {manage ? <RoyalCouncil limit={wide ? 6 : 4} /> : null}
    </View>
  );
}

export const KeepScreen = perProfile(function KeepPage() {
  const { width } = useWindowDimensions();
  const [contentW, setW] = useState(0);
  const cw = contentW || width;
  const wide = cw >= 980;
  const phone = cw < 640;
  const [edit, setEdit] = useState(false);
  const fold = !wide;
  const kingdom = (
    <View style={{ gap: space.sm }}>
      <CastleBanner><KeepIdentity compact={phone} onEdit={() => setEdit(true)} /></CastleBanner>
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap', alignItems: 'center' }}>
        <CastleEvolutionButton />
        <KeepShare />
      </View>
      {/* Made fresh each time it opens, so it never shows or saves another profile's (or an older) level and power. */}
      {edit ? <KeepProfileEditor visible onClose={() => setEdit(false)} /> : null}
    </View>
  );
  const development = <Panel id="development" title="Current Development" icon={Target} foldable={false}><CurrentDevelopment wide={wide} /></Panel>;
  const keepState = useKeep();
  const setKeep = useAppStore((s) => s.setKeep);
  const legacyOpen = keepState.folded.includes('legacy');
  const overview = (
    <Panel id="overview" title="Kingdom Overview" icon={BarChart3} foldable={false}>
      <KeepOverview cols={wide ? 2 : phone ? 2 : 4} />
      {legacyOpen ? null : (
        <Pressable onPress={() => setKeep({ folded: [...keepState.folded, 'legacy'] })} accessibilityRole="button" style={{ minHeight: 36, justifyContent: 'center' }}>
          <Text style={[type.caption, { color: palette.cyan, fontWeight: '600' }]}>History, achievements and charts ›</Text>
        </Pressable>
      )}
    </Panel>
  );
  const districts = <Panel id="districts" title="Kingdom Districts" icon={Map} foldable={fold} subtitle="Each opens the tool for that part of your kingdom"><KeepDistricts cols={phone ? 2 : 3} /></Panel>;
  const court = <Panel id="court" title="The Royal Court" icon={Crown} foldable={fold}><RoyalCourt wide={wide} /></Panel>;
  // Loaded only when opened: achievements, chronicle and charts.
  const legacy = (
    <Panel id="legacy" title="Kingdom Legacy" icon={Award} foldable subtitle="Milestones, achievements, history and charts">
      <TrophyRoom preview />
      <RoyalChronicle />
      <KingdomStatistics />
    </Panel>
  );
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ gap: space.md }}>
      {kingdom}
      <KeepInvite />
      {wide ? (
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
          <View style={{ flex: 62, minWidth: 0, gap: space.md }}>{development}{districts}</View>
          <View style={{ flex: 38, minWidth: 320, gap: space.md }}>{overview}{court}{legacy}</View>
        </View>
      ) : (
        <View style={{ gap: space.md }}>{development}{overview}{districts}{court}{legacy}</View>
      )}
    </View>
  );
});
