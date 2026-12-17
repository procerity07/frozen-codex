import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowUpDown, Heart, Images, LayoutGrid, List, Maximize2, Search, SlidersHorizontal } from 'lucide-react-native';
import { ArtViewer } from '@/components/heroes/ArtViewer';
import { ArtTile, CollectionStats, GridHeroCard, hasEnhancedArt } from '@/components/heroes/CollectionParts';
import { PanoramaBanner, PANORAMA_BREAKPOINT } from '@/components/domain/PanoramaBanner';
import { CODEX_PANORAMA } from '@/components/domain/codexArt';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { collectionLabel, galleryColumns } from '@/lib/heroArt';
import { DEFAULT_ART_PREFS, rosterLayout, type HeroSort } from '@/lib/artPrefs';
import type { Element, Hero, Rarity, UnitType } from '@/types/game';
import { listHeroes } from '@/db/repo';
import { bondGifts, bondGroups, bondLevels, curioStarCosts, heroCurios, heroes as seedHeroes, troopTriangle } from '@/data/seed';
import { elementColors, palette, rarityColors, space, tint, troopColors, type } from '@/theme';
import { AdvancedLink, ModeTabs, useDetailMode, DetailModeContext, Badge, Button, Card, Chip, ChipRow, CollapsibleSection, ElementEmblem, EmptyState, Field, NumberField, Row, Screen, SectionHeader, Segmented, Stat, Table, TroopEmblem } from '@/components/ui';
import { HeroCard } from '@/components/domain/HeroCard';
import { HeroPortrait } from '@/components/domain/HeroPortrait';
import { useColumns, useDesktop } from '@/lib/layout';
import { ElementWheel, TroopTriangle } from '@/components/domain/CounterVisualizers';
import { useDataVersion } from '@/store/useLiveData';
import { useAppStore } from '@/store/useAppStore';
import { bondExpBetween, bondGiftPlan, curioCost, fmtFull } from '@/lib/calculators';
import { civilBonuses, clampEntry, enhancementLabel, promotionStatus, requiredEnhancementForBond, type CivilBonus } from '@/lib/roster';

const ELEMENTS: Element[] = ['Fire', 'Ice', 'Nature', 'Light', 'Dark'];
const RARITIES: Rarity[] = [6, 5, 4, 3, 2];
const UNITS: UnitType[] = ['Infantry', 'Cavalry', 'Archer', 'All-round', 'Civil'];
const VIEWS = ['Codex', 'Mine', 'Reference'] as const;

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export default function HeroesScreen() {
  const [view, setView] = useState<(typeof VIEWS)[number]>('Codex');
  // ?view= opens a section directly (used by the Tools hub).
  const params = useLocalSearchParams<{ view?: string }>();
  useEffect(() => { if (params.view && (VIEWS as readonly string[]).includes(params.view)) setView(params.view as (typeof VIEWS)[number]); }, [params.view]);
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.xs }}>
        <Segmented options={VIEWS} value={view} onChange={setView} labels={{ Codex: 'All Heroes', Mine: 'My Heroes', Reference: 'Hero Tools' }} />
      </View>
      {view === 'Codex' ? <Codex /> : view === 'Mine' ? <MyHeroes onBrowse={() => setView('Codex')} /> : <Reference />}
    </View>
  );
}

const SORT_LABEL: Record<HeroSort, string> = { focus: 'Recommended', name: 'Name A–Z', rarity: 'Rarity' };
const QUICK_UNITS: UnitType[] = ['Infantry', 'Cavalry', 'Archer'];

function Codex() {
  const focus = useAppStore((s) => s.troopFocus);
  const [q, setQ] = useState('');
  const [els, setEls] = useState<Element[]>([]);
  const [rars, setRars] = useState<Rarity[]>([]);
  const [units, setUnits] = useState<UnitType[]>([]);
  const [rows, setRows] = useState<Hero[]>([]);
  const roster = useAppStore((s) => s.roster);
  const [own, setOwn] = useState<'all' | 'owned' | 'missing'>('all');
  const [showFilters, setShowFilters] = useState(false);
  const favs = useAppStore((s) => s.favouriteHeroes ?? []);
  const savedPrefs = useAppStore((s) => s.artPrefs);
  const artPrefs = { ...DEFAULT_ART_PREFS, ...savedPrefs };
  const setArtPrefs = useAppStore((s) => s.setArtPrefs);
  const [favOnly, setFavOnly] = useState(false);
  const [viewer, setViewer] = useState<{ start?: string; showcase?: boolean } | null>(null);
  const [allList, setAllList] = useState<Hero[]>([]);
  const artMode = artPrefs.gallery === 'art';
  const layout = rosterLayout(savedPrefs);
  const mode: 'grid' | 'list' | 'art' = artMode ? 'art' : layout;
  const sort: HeroSort = artPrefs.sort ?? 'focus';
  const sheetCount = els.length + rars.length + (own === 'all' ? 0 : 1) + units.filter((u) => u === 'All-round' || u === 'Civil').length + (artMode && artPrefs.enhancedOnly ? 1 : 0);
  const anyFilter = sheetCount + (favOnly ? 1 : 0) + units.filter((u) => QUICK_UNITS.includes(u)).length + (q.trim() ? 1 : 0) > 0;
  const clearAll = () => { setQ(''); setEls([]); setRars([]); setOwn('all'); setFavOnly(false); setUnits([]); if (artPrefs.enhancedOnly) setArtPrefs({ enhancedOnly: false }); };

  const dataVersion = useDataVersion();
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      listHeroes({ query: q.trim() || undefined, elements: els, rarities: rars, unitTypes: units })
        .then((r) => { if (alive) setRows(r); })
        .catch(() => { if (alive) setRows([]); });
    }, 120);
    return () => { alive = false; clearTimeout(t); };
  }, [q, els, rars, units, dataVersion]);
  useEffect(() => { listHeroes({}).then(setAllList).catch(() => setAllList([])); }, [dataVersion]);

  // Columns come from the measured width of this list, not the app-wide helper.
  const [listW, setListW] = useState(0);
  const contentW = Math.max(0, listW - space.lg * 2);
  const cols = mode === 'list' ? listCols(contentW) : galleryColumns(contentW, space.sm);
  const sorted = useMemo(() => {
    let filtered = own === 'all' ? rows : rows.filter((h) => (own === 'owned') === !!roster[h.id]);
    if (favOnly) filtered = filtered.filter((h) => favs.includes(h.id));
    const out = [...filtered];
    if (sort === 'name') out.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'rarity') out.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));
    else if (focus !== 'All') out.sort((a, b) => Number(b.unitType === focus) - Number(a.unitType === focus));
    return out;
  }, [rows, focus, own, roster, favOnly, favs, sort]);
  // Enhanced-only applies to the artwork grid and viewer only; the roster always lists every matching hero.
  const artList = useMemo(() => (artPrefs.enhancedOnly ? sorted.filter((h) => hasEnhancedArt(h.id)) : sorted), [sorted, artPrefs.enhancedOnly]);
  const data = mode === 'art' ? artList : sorted;
  const withArt = useMemo(() => allList.filter((h) => hasEnhancedArt(h.id)).length, [allList]);
  const label = collectionLabel({ query: q, units, elements: els, rarities: rars, own, favourites: favOnly, enhancedOnly: artPrefs.enhancedOnly });
  const openViewer = (start?: string, showcase?: boolean) => setViewer({ start: start ?? artList.find((h) => hasEnhancedArt(h.id))?.id ?? artList[0]?.id, showcase });
  const quickActive = (u: UnitType) => units.includes(u);

  const header = (
    <View style={{ paddingBottom: space.xs, gap: space.sm }}>
      <View style={{ paddingHorizontal: space.lg, paddingTop: 2 }}>
        <PanoramaBanner art={CODEX_PANORAMA.hall} height={{ wide: 104, narrow: 84 }}>
          <Text style={[type.title, { fontFamily: 'Cinzel_700Bold', color: palette.gold, fontSize: listW >= PANORAMA_BREAKPOINT ? 32 : 22 }]} accessibilityRole="header">Hall of Legends</Text>
          <Text style={[type.caption, { color: palette.text }]}>{allList.length ? `${allList.length} heroes · ${withArt} illustrations` : ' '}</Text>
        </PanoramaBanner>
      </View>
      <View style={{ paddingHorizontal: space.lg, gap: space.sm }}>
        <Row style={{ gap: space.xs }}>
          <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Search size={16} color={palette.textMuted} />
            <View style={{ flex: 1 }}><Field placeholder="Search heroes, skills, sources" value={q} onChangeText={setQ} autoCorrect={false} accessibilityLabel="Search heroes" /></View>
          </View>
          <ToolButton label={sheetCount ? `Filters (${sheetCount})` : 'Filters'} compactLabel={sheetCount ? String(sheetCount) : undefined} a11y={`Filters${sheetCount ? `, ${sheetCount} active` : ''}`} active={sheetCount > 0} onPress={() => setShowFilters(true)} icon={<SlidersHorizontal size={16} color={sheetCount ? palette.cyan : palette.textMuted} />} wide={contentW >= 520} />
        </Row>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, flexWrap: contentW >= 760 ? 'nowrap' : 'wrap' }}>
          <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, flexBasis: contentW >= 760 ? 0 : '100%' }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, alignItems: 'center' }} accessibilityLabel="Quick filters">
              <Chip label="All" active={!units.some((u) => QUICK_UNITS.includes(u)) && !favOnly} onPress={() => { setUnits(units.filter((u) => !QUICK_UNITS.includes(u))); setFavOnly(false); }} />
              {QUICK_UNITS.map((u) => <Chip key={u} label={u} active={quickActive(u)} color={troopColors[u]} leading={<TroopEmblem type={u} size={14} />} onPress={() => setUnits(toggle(units, u))} />)}
              <Chip label="Favourites" active={favOnly} color="#F07A8A" leading={<Heart size={14} color="#F07A8A" />} onPress={() => setFavOnly(!favOnly)} />
            </ScrollView>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginLeft: 'auto' }}>
            <SortMenu value={sort} onChange={(v) => setArtPrefs({ sort: v })} focus={focus} />
            <View accessibilityRole="radiogroup" accessibilityLabel="View" style={{ flexDirection: 'row', borderWidth: 1, borderColor: palette.border, borderRadius: 10, overflow: 'hidden' }}>
              <ModeBtn icon={LayoutGrid} label="Grid" on={mode === 'grid'} onPress={() => setArtPrefs({ gallery: 'standard', layout: 'grid' })} />
              <ModeBtn icon={List} label="List" on={mode === 'list'} onPress={() => setArtPrefs({ gallery: 'standard', layout: 'list' })} />
              <ModeBtn icon={Images} label="Art Gallery" on={mode === 'art'} onPress={() => setArtPrefs({ gallery: 'art' })} gold />
            </View>
            <Pressable onPress={() => openViewer()} disabled={!artList.length} accessibilityRole="button" accessibilityLabel="View artwork" {...({ title: 'View artwork' } as object)}
              style={({ focused }: any) => ({ minHeight: 40, minWidth: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: space.sm, borderRadius: 10, borderWidth: focused ? 2 : 1, borderColor: focused ? palette.cyan : tint(palette.gold, 0.5), backgroundColor: tint(palette.gold, 0.08), opacity: artList.length ? 1 : 0.4 })}>
              <Maximize2 size={16} color={palette.gold} />
              {contentW >= 420 ? <Text style={[type.caption, { color: palette.gold, fontWeight: '700' }]}>View artwork</Text> : null}
            </Pressable>
          </View>
        </View>
        <Text style={[type.caption, { marginTop: -2 }]}>
          {`${data.length} ${mode === 'art' ? (data.length === 1 ? 'illustration' : 'illustrations') : data.length === 1 ? 'hero' : 'heroes'}`}
          {sort === 'focus' && focus !== 'All' ? ` · ${focus} first (your troop focus)` : sort === 'focus' ? '' : ` · by ${SORT_LABEL[sort].toLowerCase()}`}
        </Text>
        {mode === 'art' ? (
          <CollapsibleSection title="Collection summary" initiallyOpen={false}>
            <CollectionStats all={allList} favs={favs} roster={roster} />
            <Row style={{ marginTop: space.xs, flexWrap: 'wrap', gap: space.xs }}>
              <Chip label={artPrefs.names ? 'Hide names' : 'Show names'} onPress={() => setArtPrefs({ names: !artPrefs.names })} />
              <Chip label="Start Showcase Mode" color={palette.gold} onPress={() => openViewer(undefined, true)} />
            </Row>
          </CollapsibleSection>
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1 }} onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (Math.abs(w - listW) > 1) setListW(w); }}>
    <FlatList
      key={`${mode}-${cols}`}
      numColumns={cols}
      columnWrapperStyle={cols > 1 ? { paddingHorizontal: space.lg, gap: space.sm } : undefined}
      initialNumToRender={mode === 'list' ? 10 : cols * 4}
      windowSize={7}
      data={listW ? data : []}
      keyExtractor={(h) => h.id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 96 }}
      ListHeaderComponent={header}
      renderItem={({ item }) => (
        <View style={cols > 1 ? { flex: 1 / cols, maxWidth: `${100 / cols}%` as never } : { paddingHorizontal: space.lg }}>
          {mode === 'art' ? <ArtTile hero={item} fav={favs.includes(item.id)} names={artPrefs.names} onPress={() => openViewer(item.id)} />
            : mode === 'grid' ? <GridHeroCard hero={item} fav={favs.includes(item.id)} highlighted={focus !== 'All' && item.unitType === focus} owned={roster[item.id] ? clampEntry(item, roster[item.id]) : undefined} onPress={() => router.push(`/hero/${item.id}`)} />
            : <HeroCard hero={item} focus={focus} owned={roster[item.id] ? clampEntry(item, roster[item.id]) : undefined} onPress={() => router.push(`/hero/${item.id}`)} />}
        </View>
      )}
      ListEmptyComponent={!listW ? undefined : (
        <View style={{ paddingHorizontal: space.lg, alignItems: 'center', gap: space.sm }}>
          {favOnly && !favs.length ? <EmptyState title="No favourite heroes yet" body="Tap the heart under an illustration in the Art Gallery. Favourites are separate from the heroes you own." />
            : mode === 'art' && sorted.length ? <EmptyState title="No illustrations match" body="These heroes have no enhanced artwork yet. Turn off Enhanced artwork only, or clear the filters." />
            : <EmptyState title="No heroes match" body="Clear a filter or try a shorter search." />}
          {anyFilter ? <Row style={{ gap: space.xs }}><Button compact variant="secondary" label="Clear filters" onPress={clearAll} /></Row> : null}
        </View>
      )}
    />
    <BottomSheet visible={showFilters} onClose={() => setShowFilters(false)} title="Filters" subtitle={sheetCount ? `${sheetCount} active` : 'Narrow the hero list'}>
      <View style={{ gap: 6 }}>
        <Text style={type.caption}>Collection</Text>
        <ChipRow>
          <Chip label="Owned" active={own === 'owned'} color={palette.success} onPress={() => setOwn(own === 'owned' ? 'all' : 'owned')} />
          <Chip label="Missing" active={own === 'missing'} onPress={() => setOwn(own === 'missing' ? 'all' : 'missing')} />
        </ChipRow>
        <Text style={type.caption}>Element</Text>
        <ChipRow>{ELEMENTS.map((e) => <Chip key={e} label={e} active={els.includes(e)} color={elementColors[e]} leading={<ElementEmblem element={e} size={16} />} onPress={() => setEls(toggle(els, e))} />)}</ChipRow>
        <Text style={type.caption}>Rarity</Text>
        <ChipRow>{RARITIES.map((r) => <Chip key={r} label={`${r}-Star`} active={rars.includes(r)} color={rarityColors[r]} onPress={() => setRars(toggle(rars, r))} />)}</ChipRow>
        <Text style={type.caption}>Other roles</Text>
        <ChipRow>{(['All-round', 'Civil'] as UnitType[]).map((u) => <Chip key={u} label={u} active={units.includes(u)} color={troopColors[u]} leading={<TroopEmblem type={u} size={16} />} onPress={() => setUnits(toggle(units, u))} />)}</ChipRow>
        <Text style={type.caption}>Art Gallery</Text>
        <ChipRow><Chip label="Enhanced artwork only" active={artPrefs.enhancedOnly} color={palette.gold} onPress={() => setArtPrefs({ enhancedOnly: !artPrefs.enhancedOnly })} /></ChipRow>
        <Text style={type.caption}>Applies to the Art Gallery and the viewer. The hero list always shows every matching hero.</Text>
        <Row style={{ marginTop: space.sm, gap: space.xs }}>
          {anyFilter ? <View style={{ flex: 1 }}><Button variant="secondary" label="Clear all" onPress={clearAll} /></View> : null}
          <View style={{ flex: 1 }}><Button label={`Show ${data.length} ${mode === 'art' ? 'illustrations' : 'heroes'}`} onPress={() => setShowFilters(false)} /></View>
        </Row>
      </View>
    </BottomSheet>
    <ArtViewer open={!!viewer} heroes={artList} contextLabel={label} allHeroes={allList} startId={viewer?.start} startShowcase={viewer?.showcase} onClose={() => setViewer(null)} onClearFilters={anyFilter ? clearAll : undefined} />
    </View>
  );
}

/** List mode keeps the existing card list: one column on phones, more on wide screens. */
function listCols(w: number) { return Math.max(1, Math.min(4, Math.floor(w / 340))); }

function ToolButton({ label, compactLabel, a11y, active, onPress, icon, wide }: { label: string; compactLabel?: string; a11y: string; active: boolean; onPress: () => void; icon: ReactNode; wide: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y}
      style={({ focused }: any) => ({ minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: space.sm, borderRadius: 10, borderWidth: focused ? 2 : 1, borderColor: focused ? palette.cyan : active ? palette.cyan : palette.border, backgroundColor: palette.surface })}>
      {icon}
      {wide ? <Text style={[type.caption, { color: active ? palette.cyan : palette.text, fontWeight: '700' }]}>{label}</Text> : compactLabel ? <Text style={[type.caption, { color: palette.cyan, fontWeight: '700' }]}>{compactLabel}</Text> : null}
    </Pressable>
  );
}

function ModeBtn({ icon: Icon, label, on, onPress, gold }: { icon: typeof LayoutGrid; label: string; on: boolean; onPress: () => void; gold?: boolean }) {
  const c = on ? (gold ? palette.gold : palette.cyan) : palette.textMuted;
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label} {...({ title: label } as object)}
      style={({ focused }: any) => ({ width: 44, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? tint(c, 0.16) : 'transparent', borderWidth: focused ? 2 : 0, borderColor: palette.cyan })}>
      <Icon size={18} color={c} />
    </Pressable>
  );
}

function SortMenu({ value, onChange, focus }: { value: HeroSort; onChange: (v: HeroSort) => void; focus: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`Sort: ${SORT_LABEL[value]}`}
        style={({ focused }: any) => ({ minHeight: 40, minWidth: 44, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: space.sm, borderRadius: 10, borderWidth: focused ? 2 : 1, borderColor: focused ? palette.cyan : palette.border })}>
        <ArrowUpDown size={16} color={palette.textMuted} />
        <Text style={[type.caption, { color: palette.text }]}>{SORT_LABEL[value]}</Text>
      </Pressable>
      <BottomSheet visible={open} onClose={() => setOpen(false)} title="Sort heroes" heightRatio={0.5}>
        {(['focus', 'name', 'rarity'] as HeroSort[]).map((k) => (
          <Pressable key={k} onPress={() => { onChange(k); setOpen(false); }} accessibilityRole="radio" accessibilityState={{ checked: value === k }}
            style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: space.sm, borderRadius: 10, backgroundColor: value === k ? tint(palette.cyan, 0.12) : 'transparent' }}>
            <Text style={[type.body, { color: value === k ? palette.cyan : palette.text }]}>{SORT_LABEL[k]}</Text>
            {k === 'focus' ? <Text style={type.caption}>{focus === 'All' ? 'Default order' : `${focus} heroes first, from your troop focus`}</Text> : null}
          </Pressable>
        ))}
      </BottomSheet>
    </>
  );
}

const signed = (n: number, text: string) => (n < 0 ? `-${text.replace('-', '')}` : `+${text}`);
const BONUS_UNIT = (b: CivilBonus) => (b.value === null ? '' : b.unit === '%' ? `${signed(b.value, String(b.value))}%` : b.unit === 'min' ? `${b.value} min` : signed(b.value, fmtFull(b.value)));

function MyHeroes({ onBrowse }: { onBrowse: () => void }) {
  const [mode, setMode] = useDetailMode();
  const roster = useAppStore((s) => s.roster);
  const focus = useAppStore((s) => s.troopFocus);
  const owned = seedHeroes.filter((h) => roster[h.id]).sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));
  const bonuses = civilBonuses(owned, roster);
  const troopCap = bonuses.filter((b) => b.active && b.stat === 'troopCap' && b.value !== null).reduce((s, b) => s + b.value!, 0);
  const promotable = owned.filter((h) => promotionStatus(h, clampEntry(h, roster[h.id])).eligible);
  const byUnit = (['Infantry', 'Cavalry', 'Archer', 'All-round', 'Civil'] as UnitType[]).map((u) => ({ u, n: owned.filter((h) => h.unitType === u).length }));

  if (!owned.length) {
    return (
      <Screen>
        <EmptyState title="No heroes added yet" body="Open any hero in All Heroes and tap “I own this hero” to add it here." />
        <View style={{ alignItems: 'center', gap: space.sm }}>
          <Button label="Add all my heroes at once" onPress={() => router.push('/tools/roster-setup')} />
          <Chip label="Browse All Heroes" onPress={onBrowse} />
        </View>
      </Screen>
    );
  }

  return (
    <DetailModeContext.Provider value={mode}>
    <Screen>
      <View style={{ marginTop: space.sm }}><ModeTabs mode={mode} onChange={setMode} /></View>
      <Row style={{ gap: space.xs }}>
        <View style={{ flex: 1 }}><Button variant="secondary" label="Update from screenshots" onPress={() => router.push('/tools/roster-setup?scan=1')} /></View>
        <View style={{ flex: 1 }}><Button variant="secondary" label="Add or update many" onPress={() => router.push('/tools/roster-setup')} /></View>
      </Row>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Stat label="Heroes owned" value={`${owned.length} / ${seedHeroes.length}`} color={palette.cyan} />
          <Stat label="6★ heroes" value={String(owned.filter((h) => clampEntry(h, roster[h.id]).stars === 6).length)} align="right" />
        </Row>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.md }}>
          {byUnit.filter((x) => x.n).map((x) => <Badge key={x.u} label={`${x.u} ${x.n}`} color={troopColors[x.u]} />)}
        </View>
      </Card>

      {promotable.length ? (
        <>
          <SectionHeader title="Ready to promote to 6★" />
          <ChipRow>{promotable.map((h) => <Chip key={h.id} label={h.name} color={palette.gold} active leading={<HeroPortrait hero={h} size={22} emblem={false} />} onPress={() => router.push(`/hero/${h.id}`)} />)}</ChipRow>
        </>
      ) : null}

      {mode === 'essential' ? <AdvancedLink label="Civil bonuses from your heroes" onPress={() => setMode('advanced')} /> : <CollapsibleSection title="Civil bonuses (passive city bonuses)" subtitle={`Benefits your heroes give even when they aren't marching${troopCap ? ` · known troop capacity +${fmtFull(troopCap)}` : ''}`} right={<Badge label={String(bonuses.length)} color={palette.gold} />} initiallyOpen={false}>
      {bonuses.length ? (
        <Card style={{ paddingVertical: space.sm }}>
          {bonuses.map((b, i) => (
            <Row key={`${b.heroId}-${b.skill}`} style={{ paddingVertical: 6, alignItems: 'flex-start', borderTopWidth: i ? 1 : 0, borderTopColor: palette.border }}>
              <View style={{ flex: 1 }}>
                <Text style={[type.body, !b.active && { color: palette.textMuted }]}>{b.skill}</Text>
                <Text style={type.caption}>{b.hero} · {b.note}</Text>
              </View>
              <Text style={[type.number, { color: b.active && b.value !== null ? palette.gold : palette.textMuted }]}>{b.active ? BONUS_UNIT(b) || '—' : 'Locked'}</Text>
            </Row>
          ))}
        </Card>
      ) : (
        <Card><Text style={type.bodySecondary}>None of your heroes have civil skills yet.</Text></Card>
      )}
      </CollapsibleSection>}

      <SectionHeader title="Your heroes" subtitle="Tap a hero to update stars, level, enhancement and bond" />
      {owned.map((h) => (
        <HeroCard key={h.id} hero={h} focus={focus} owned={clampEntry(h, roster[h.id])} onPress={() => router.push(`/hero/${h.id}`)} />
      ))}
      <Text style={[type.caption, { marginTop: space.sm }]}>Bonuses show — where the wiki doesn't list a value for that enhancement level, and those are left out of the troop capacity total.</Text>
    </Screen>
    </DetailModeContext.Provider>
  );
}

/** Reference tables in one place, each folded. */
function Reference() {
  const [mode, setMode] = useDetailMode();
  return (
    <DetailModeContext.Provider value={mode}>
    <Screen>
      <View style={{ marginTop: space.sm }}><ModeTabs mode={mode} onChange={setMode} /></View>
      <CollapsibleSection title="Matchups" subtitle="Element wheel, troop triangle, formations" initiallyOpen={false}><Counters /></CollapsibleSection>
      {mode === 'essential' ? <AdvancedLink label="Bond and curio planners" onPress={() => setMode('advanced')} /> : <>
      <CollapsibleSection title="Bonds" subtitle="Bond EXP planner, gifts, bond groups" initiallyOpen={false}><Bonds /></CollapsibleSection>
      <CollapsibleSection title="Curios" subtitle="Ascend calculator, star costs, encyclopedia" initiallyOpen={false}><Curios /></CollapsibleSection>
      </>}
    </Screen>
    </DetailModeContext.Provider>
  );
}

function Counters() {
  return (
    <>
      <SectionHeader title="Match-3 elemental wheel" subtitle="Tap an element to trace its matchups" />
      <Card><ElementWheel /></Card>
      <SectionHeader title="Kingdom troop triangle" subtitle="Infantry › Archer › Cavalry › Infantry" />
      <Card><TroopTriangle /></Card>
      <SectionHeader title="Institute Lv. 28 formations" />
      {troopTriangle.formations.map((f) => (
        <Card key={f.name}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={type.heading}>{f.name}</Text>
            <Badge label={f.unlock} color={palette.cyan} />
          </Row>
          <Text style={[type.bodySecondary, { marginTop: 4 }]}>{f.effect}</Text>
        </Card>
      ))}
    </>
  );
}

function Bonds() {
  const [from, setFrom] = useState(1);
  const [to, setTo] = useState(30);
  const roster = useAppStore((s) => s.roster);
  const [heroId, setHeroId] = useState<string | null>(null);
  const ownedHeroes = seedHeroes.filter((h) => roster[h.id]);
  const picked = heroId ? seedHeroes.find((h) => h.id === heroId) : undefined;
  const pickedEntry = picked && roster[picked.id] ? clampEntry(picked, roster[picked.id]) : undefined;
  const [owned, setOwned] = useState<Record<number, number>>({});
  const f = Math.min(Math.max(1, from), bondLevels.length);
  const t = Math.min(Math.max(f, to), bondLevels.length);
  const need = bondExpBetween(bondLevels, f, t);
  const plan = bondGiftPlan(bondGifts, owned, need);
  const ownedExp = bondGifts.reduce((s, g) => s + (owned[g.tier] ?? 0) * g.exp, 0);
  const nameOf = (id: string) => seedHeroes.find((h) => h.id === id)?.name ?? id;
  return (
    <>
      <SectionHeader title="Bond EXP planner" subtitle="Lv. 1–95 · Lv. 1 and Lv. 95 EXP from the wiki, levels between estimated" />
      {ownedHeroes.length ? (
        <ChipRow>
          {ownedHeroes.map((h) => (
            <Chip key={h.id} label={h.name} active={h.id === heroId} leading={<HeroPortrait hero={h} size={22} emblem={false} />} onPress={() => {
              if (h.id === heroId) { setHeroId(null); return; }
              setHeroId(h.id);
              const e = clampEntry(h, roster[h.id]);
              setFrom(e.bond);
              setTo(Math.min(bondLevels.length, e.bond + 10));
            }} />
          ))}
        </ChipRow>
      ) : null}
      <Card>
        <Row>
          <NumberField label="Current level" value={from} onChange={setFrom} min={1} max={bondLevels.length} />
          <NumberField label="Target level" value={to} onChange={setTo} min={1} max={bondLevels.length} />
        </Row>
        <Row style={{ marginTop: space.md, justifyContent: 'space-between' }}>
          <Stat label="EXP needed" value={fmtFull(need)} color={palette.cyan} />
          <Stat label="EXP in bag" value={fmtFull(ownedExp)} align="right" color={ownedExp >= need ? palette.success : palette.gold} />
        </Row>
        {pickedEntry && requiredEnhancementForBond(t) !== null && pickedEntry.enhancement < requiredEnhancementForBond(t)! ? (
          <Text style={[type.caption, { marginTop: space.sm, color: palette.danger }]}>
            {picked!.name} is {enhancementLabel(pickedEntry.enhancement)}; bond Lv. {t} needs {enhancementLabel(requiredEnhancementForBond(t)!)} enhancement.
          </Text>
        ) : null}
        <Text style={[type.caption, { marginTop: space.sm }]}>Lv. {f}{bondLevels[f - 1]?.title ? ` ${bondLevels[f - 1]!.title}` : ''} → Lv. {t}{bondLevels[t - 1]?.title ? ` ${bondLevels[t - 1]!.title}` : ''}</Text>
      </Card>
      <SectionHeader title="Bond gifts in bag" />
      <Card>
        {bondGifts.map((g) => (
          <Row key={g.tier} style={{ marginBottom: space.sm }}>
            <View style={{ flex: 1 }}>
              <Text style={type.body}>T{g.tier} {g.name}</Text>
              <Text style={type.caption}>{fmtFull(g.exp)} EXP each{g.sameElementExp ? ` · ${fmtFull(g.sameElementExp)} to a same-element hero` : ''}</Text>
            </View>
            <NumberField value={owned[g.tier] ?? 0} onChange={(n) => setOwned({ ...owned, [g.tier]: n })} width={100} />
          </Row>
        ))}
        <Text style={[type.caption, { marginTop: space.sm }]}>
          Use: {plan.used.length ? plan.used.map((u) => `${u.count}× T${u.tier}`).join(', ') : 'nothing yet'}
          {plan.shortfall > 0 ? ` · short ${fmtFull(plan.shortfall)} EXP` : ' · target reachable'}
        </Text>
      </Card>
      <SectionHeader title="Bond groups" />
      {bondGroups.map((g) => (
        <Card key={g.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={[type.heading, { flex: 1 }]}>{g.name}</Text>
            {g.verified === false || g.bonusesVerified === false ? <Badge label={g.verified === false ? 'Not verified' : 'Bonuses not verified'} color={palette.textMuted} /> : null}
          </Row>
          <Text style={[type.caption, { marginTop: 2 }]}>{[...g.members.map(nameOf), ...(g.otherMembers ?? [])].join(' · ')}</Text>
          <View style={{ marginTop: space.sm, gap: 4 }}>
            {g.bonuses.map((b, i) => (
              <Row key={i}>{b.level > 0 ? <Badge label={`Lv. ${b.level}`} color={palette.gold} /> : null}<Text style={[type.bodySecondary, { flex: 1 }]}>{b.effect}</Text></Row>
            ))}
          </View>
        </Card>
      ))}
    </>
  );
}

function Curios() {
  const [from, setFrom] = useState(0);
  const [to, setTo] = useState(5);
  const c = curioCost(curioStarCosts, Math.min(from, 10), Math.min(Math.max(from, to), 10));
  return (
    <>
      <SectionHeader title="Curio upgrade calculator" subtitle="Ascend = raise a curio's star rating. Unlocks at Weapon Forge Lv. 20" />
      <Card>
        <Row>
          <NumberField label="Current star" value={from} onChange={setFrom} max={10} />
          <NumberField label="Target star" value={to} onChange={setTo} max={10} />
        </Row>
        <Row style={{ marginTop: space.md, justifyContent: 'space-between' }}>
          <Stat label="Curio Spinel" value={fmtFull(c.spinel)} color={palette.cyan} />
          <Stat label="Curio Crystal" value={fmtFull(c.crystal)} color={palette.gold} align="right" />
        </Row>
        {c.unlocks.map((u) => <Text key={u} style={[type.caption, { marginTop: 4 }]}>{u}</Text>)}
      </Card>
      <SectionHeader title="Star cost table" />
      <Table
        rows={curioStarCosts}
        columns={[
          { key: 's', title: 'Star', flex: 0.6, render: (r) => `${r.star}` },
          { key: 'sp', title: 'Spinel', align: 'right', render: (r) => fmtFull(r.spinel) },
          { key: 'cr', title: 'Crystal', align: 'right', render: (r) => fmtFull(r.crystal) },
          { key: 'u', title: 'Unlocks', flex: 2, render: (r) => r.unlocks },
        ]}
        highlight={(r) => r.star > from && r.star <= to}
      />
      <SectionHeader title="Curio encyclopedia" />
      <Text style={[type.caption, { marginBottom: space.sm }]}>Exclusive curios from the community wiki (matches the game). Legendary values shown; open a hero for every quality.</Text>
      {heroCurios.map((k) => {
        const owner = seedHeroes.find((h) => h.id === k.heroId);
        return (
          <Card key={k.id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={[type.heading, { flex: 1 }]} noTranslate>{k.name}</Text>
              <Badge label={owner?.name ?? k.heroName} color={palette.gold} />
            </Row>
            <Text style={[type.bodySecondary, { marginTop: 4 }]} noTranslate>
              {k.exclusive.map((a) => `${a.name} +${a.values[4] ?? '—'}${a.unit === '%' ? '%' : ''}`).join(' · ')}
            </Text>
          </Card>
        );
      })}
    </>
  );
}
