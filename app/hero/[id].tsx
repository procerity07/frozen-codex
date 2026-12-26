import { perProfile } from '@/components/perProfile';
import { CodexAsk } from '@/components/domain/BuildTheCodex';
import { InfoLines } from '@/components/domain/GameUI';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ChevronDown, ClipboardCheck, Crosshair, Gem, Shield, Sparkles, Swords, Users } from 'lucide-react-native';
import type { CombatRole, Hero, HeroAuditField, Match3Skill } from '@/types/game';
import { getHero } from '@/db/repo';
import { bondGroups } from '@/data/seed';
import { useEvents } from '@/store/useLiveData';
import { ReportMistake } from '@/components/domain/FeedbackCard';
import { SoulficeCard } from '@/components/domain/SoulficeCard';
import { CurioCard } from '@/components/domain/CurioCard';
import { HeroUpgradePlanner } from '@/components/domain/UpgradeTools';
import { elementColors, palette, rarityColors, rarityLabels, space, tint, type } from '@/theme';
import { Badge, Button, Card, Chip, ChipRow, ConfidenceNote, ElementEmblem, EmptyState, RarityStars, Row, Screen, CollapsibleSection, MoreText, TroopEmblem, FadeView } from '@/components/ui';
import { combatRoleLabel, isFieldVerified, skillsCheckedInGame } from '@/lib/heroData';
import { GameTabs } from '@/components/domain/GameUI';
import { MyHeroCard } from '@/components/domain/MyHeroCard';
import { WishCard } from '@/components/domain/WishCard';
import { SkillValues } from '@/components/domain/SkillValues';
import { cleanSourceNotes, withoutTierSentence } from '@/lib/text';
import { gridFromTiers, parseTierText, type TierGrid } from '@/lib/tiers';
import { clampEntry, type RosterEntry } from '@/lib/roster';
import { useDataVersion } from '@/store/useLiveData';
import { useAppStore } from '@/store/useAppStore';
import { ProfileArt } from '@/components/heroes/CollectionParts';

const ROLE_COLORS: Record<CombatRole, string> = { Damage: palette.danger, Support: palette.cyan, Healer: palette.success };

/** Small marker for a section whose content no source has confirmed. */
function Unverified({ hero, field }: { hero: Hero; field: HeroAuditField }) {
  if ((field === 'marchSkills' || field === 'match3Skill') && !skillsCheckedInGame(hero)) return <Badge label="Not checked in-game" color={palette.warning} />;
  return isFieldVerified(hero, field) ? null : <Badge label="Not verified" color={palette.textMuted} />;
}

/** Skill text without source remarks: current value + folded level grid when the numbers can be read, then the rest of the text. */
function SkillBody({ text, entry, grid, unit, requirement }: { text: string; entry?: RosterEntry; grid?: TierGrid; unit?: string; requirement?: string }) {
  const unlock = Number(/unlocks at (?:lv\.|level)\s*(\d+)/i.exec(`${text} ${requirement ?? ''}`)?.[1] ?? 0);
  const g = grid && Object.keys(grid).length ? grid : parseTierText(text);
  const clean = cleanSourceNotes(text);
  const rest = g ? withoutTierSentence(clean) : clean;
  return (
    <>
      {g ? <SkillValues grid={g} entry={entry} unit={unit ?? '%'} lockedAt={entry && unlock > entry.level ? unlock : undefined} /> : null}
      {rest ? <MoreText text={rest} style={[type.bodySecondary, { marginTop: 4 }]} /> : null}
    </>
  );
}

function Match3Section({ hero, m3 }: { hero: Hero; m3: Match3Skill }) {
  return (
    <>
      <CollapsibleSection title="Match-3 tactical skill" icon={Sparkles} right={<Unverified hero={hero} field="match3Skill" />}>
      <Card accent={elementColors[hero.element]}>
        <Text style={type.heading}>{m3.name}</Text>
        <MoreText text={cleanSourceNotes(m3.description)} style={[type.bodySecondary, { marginTop: 4 }]} />
        <Row style={{ marginTop: space.md, flexWrap: 'wrap' }}>
          {m3.charge ? <Badge label={`Charge: ${m3.charge}`} color={palette.cyan} /> : null}
          <Badge label={m3.pattern} />
          {m3.effects.map((e) => <Badge key={e} label={e} color={palette.gold} />)}
        </Row>
      </Card>
      </CollapsibleSection>
    </>
  );
}

function HeroDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [hero, setHero] = useState<Hero | null | undefined>(undefined);
  const dataVersion = useDataVersion();
  useEffect(() => { getHero(String(id)).then(setHero).catch(() => setHero(null)); }, [id, dataVersion]);
  const rawEntry = useAppStore((st) => st.roster[String(id)]);
  const events = useEvents();
  const curio = useAppStore((st) => st.curioChoice[String(id)]);
  const soul = useAppStore((st) => st.soulficeChoice[String(id)]);
  const [tabPick, setTab] = useState<'mine' | 'curio' | 'soulfice' | 'bonds' | 'info'>('info');
  const tab = tabPick === 'bonds' && hero && hero.rarity < 5 ? 'info' : tabPick;

  if (hero === undefined) return <Screen scrollTop><Stack.Screen options={{ title: '' }} /></Screen>;
  if (!hero) return <Screen><Stack.Screen options={{ title: 'Not found' }} /><EmptyState title="Hero not found" body="It may have been renamed or removed in a data update." /><Button variant="secondary" label="Back to Heroes" onPress={() => router.replace('/heroes')} /></Screen>;
  const entry = rawEntry ? clampEntry(hero, rawEntry) : undefined;

  const rc = rarityColors[hero.rarity];
  const groups = bondGroups.filter((g) => g.members.includes(hero.id));
  const featuredIn = events.filter((e) => e.featuredHeroes.includes(hero.id));
  const roleLabel = combatRoleLabel(hero);

  return (
    <Screen scrollTop>
      <Stack.Screen options={{ title: hero.name }} />
      <Card style={{ borderColor: tint(rc, 0.5) }}>
        <Row gap={space.md}>
          <ProfileArt hero={hero} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={type.title}>{hero.name}</Text>
            {hero.title ? <Text style={type.bodySecondary}>{hero.title}</Text> : null}
            <Row gap={6}><RarityStars rarity={hero.rarity} /><Text style={[type.caption, { color: rc }]}>{rarityLabels[hero.rarity]}</Text></Row>
          </View>
        </Row>
        <Row style={{ marginTop: space.md, flexWrap: 'wrap' }}>
          <Row gap={6}><ElementEmblem element={hero.element} size={20} /><Text style={[type.body, { color: elementColors[hero.element] }]}>{hero.element}</Text></Row>
          <Row gap={6}><TroopEmblem type={hero.unitType} size={20} /><Text style={type.body}>{hero.unitType}</Text></Row>
          {hero.role ? <Badge label={hero.role} color={palette.cyan} /> : null}
        </Row>
        <ConfidenceNote confidence={hero.confidence} />
      </Card>

      <GameTabs
        tabs={[{ key: 'info' as const, label: 'Info' }, { key: 'mine' as const, label: 'My hero' }, { key: 'curio' as const, label: 'Curio' }, { key: 'soulfice' as const, label: 'Soulfice' }, ...(hero.rarity >= 5 ? [{ key: 'bonds' as const, label: 'Bonds' }] : [])]}
        value={tab} onChange={setTab} />
      {tab === 'mine' ? (<FadeView key="mine">
      <MyHeroCard hero={hero} />
      <WishCard hero={hero} />
      {entry ? (
        <Card style={{ padding: space.md }}>
          <Text style={type.heading}>Extras</Text>
          {([
            ['Curio', curio ? `${curio.quality} ${curio.kind === 'exclusive' ? 'exclusive' : 'light'} · ${curio.stars}★ · +${curio.enhancement}${curio.equipped ? ' · equipped' : ''}` : 'Not set', 'curio'],
            ['Soulfice', soul ? `${soul.quality} ${soul.kind} · +${soul.enhancement}${soul.equipped ? ' · equipped' : ''}` : 'Not set', 'soulfice'],
            ...(hero.rarity >= 5 ? [['Bond', `Lv. ${entry.bond}`, 'bonds']] : []),
          ] as [string, string, 'curio' | 'soulfice' | 'bonds'][]).map(([label, value, key]) => (
            <Pressable key={key} accessibilityRole="button" onPress={() => setTab(key)}>
              <Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
                <Text style={type.bodySecondary}>{label}</Text>
                <Text style={[type.body, { color: value === 'Not set' ? palette.textMuted : palette.text, flexShrink: 1, textAlign: 'right' }]} noTranslate>{value}</Text>
              </Row>
            </Pressable>
          ))}
          <Text style={type.caption}>Tap a line to see details and edit it.</Text>
        </Card>
      ) : null}
      {entry ? <HeroUpgradePlanner hero={hero} entry={entry} /> : null}
      </FadeView>) : null}
      {tab === 'info' ? (<FadeView key="skills">


      {!skillsCheckedInGame(hero) ? (
        <Card accent={palette.warning}>
          <Text style={[type.body, { fontWeight: '600' }]}>Skills not checked in-game yet</Text>
          <Text style={[type.caption, { marginTop: 2 }]}>This hero's troop and hero skills come from the wiki or older data and may be wrong. Screenshots of the Troop Skill and Hero Skill tabs will fix them.</Text>
        </Card>
      ) : null}

      {hero.marchSkills.length ? (
        <>
          <CollapsibleSection title="March military skills" subtitle="Active when the hero leads or joins a march" icon={Swords} right={<Unverified hero={hero} field="marchSkills" />}>
          {hero.marchSkills.map((sk) => (
            <Card key={sk.name}>
              <Text style={type.heading}>{sk.name}</Text>
              <SkillBody text={sk.description} entry={entry} />
            </Card>
          ))}
          </CollapsibleSection>
        </>
      ) : null}

      {hero.civilSkills.length ? (
        <>
          <CollapsibleSection title="Passive civil skills" subtitle="Own-only — active without marching" icon={Shield} right={<Unverified hero={hero} field="civilSkills" />}>
          {hero.civilSkills.map((sk) => (
            <Card key={sk.name} accent={palette.gold}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={[type.heading, { flex: 1 }]}>{sk.name}</Text>
                {sk.value ? <Text style={[type.number, { color: palette.gold }]}>{sk.value < 0 ? '' : '+'}{sk.value}%</Text> : null}
              </Row>
              <SkillBody text={sk.description} entry={entry} grid={sk.tiers ? gridFromTiers(sk.tiers) : undefined} unit={sk.unit} requirement={sk.requirement} />
              <Text style={[type.caption, { marginTop: 4, color: palette.gold }]}>{cleanSourceNotes(sk.requirement)}</Text>
            </Card>
          ))}
          </CollapsibleSection>
        </>
      ) : null}

      {hero.match3Skill ? <Match3Section hero={hero} m3={hero.match3Skill} /> : null}

      </FadeView>) : null}
      {tab === 'info' ? (<FadeView key="info">
      <CollapsibleSection title="How to get" icon={Gem} right={<Unverified hero={hero} field="sources" />}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {hero.sources.map((s) => <Badge key={s} label={s} color={palette.text} />)}
      </View>
      {featuredIn.length ? (
        <ChipRow>{featuredIn.map((e) => <Chip key={e.id} label={e.name} onPress={() => router.push(`/event/${e.id}`)} />)}</ChipRow>
      ) : null}
      </CollapsibleSection>
      {groups.length && hero.rarity >= 5 ? (
        <Card>
          <Text style={[type.caption, { color: palette.gold, fontWeight: '700', letterSpacing: 1 }]}>HERO BONDS</Text>
          {groups.map((g) => (
            <Pressable key={g.id} onPress={() => setTab('bonds')} accessibilityRole="button" accessibilityLabel={`${g.name}: view requirements and bonuses`} style={{ paddingVertical: 6 }}>
              <Text style={type.body}>{g.name}</Text>
              <Text style={[type.caption, { color: palette.cyan }]}>View requirements and bonuses ›</Text>
            </Pressable>
          ))}
        </Card>
      ) : null}
      {hero.baseStats || hero.teamPicks ? (
        <CollapsibleSection title="Stats & teammates" icon={Users} subtitle={hero.baseStatsSource === 'wiki' ? (hero.teamPicks ? 'Stats from the community wiki (not checked in-game) · teammates from a hero summary sheet' : 'From the community wiki, not checked in-game') : 'From a hero summary sheet'} initiallyOpen={false}>
          <Card>
            {hero.baseStats ? <InfoLines lines={[`Base stats: ATK ${hero.baseStats.atk.toLocaleString('en-US')} · DEF ${hero.baseStats.def.toLocaleString('en-US')} · HP ${hero.baseStats.hp.toLocaleString('en-US')}`]} /> : null}
            {hero.teamPicks ? <InfoLines lines={[`Match-3 teammates: Common: ${hero.teamPicks.common.join(', ')} · Advanced: ${hero.teamPicks.advanced.join(', ')}`]} /> : null}
          </Card>
        </CollapsibleSection>
      ) : null}

      </FadeView>) : null}
      {tab === 'bonds' && hero.rarity >= 5 ? (<FadeView key="bonds">
      <CollapsibleSection title="Bonds" icon={Users} initiallyOpen>
      {!groups.length ? <Card><Text style={type.bodySecondary}>No bond groups recorded for this hero yet. A screenshot of the hero's Bond screen in the game would add them.</Text></Card> : null}
      {groups.map((g) => (
        <Card key={g.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={[type.heading, { flex: 1 }]}>{g.name}</Text>
            {g.verified === false || g.bonusesVerified === false ? <Badge label={g.verified === false ? 'Not verified' : 'Bonuses not verified'} color={palette.textMuted} /> : null}
          </Row>
          {g.bonuses.map((b, i) => <Text key={i} style={type.bodySecondary}>{b.level > 0 ? `Lv. ${b.level}: ` : ''}{b.effect}</Text>)}
        </Card>
      ))}
      </CollapsibleSection>
      </FadeView>) : null}
      {tab === 'curio' ? (<FadeView key="curio">
      <CollapsibleSection title="Curio" icon={Sparkles} subtitle={hero.rarity >= 5 ? 'Exclusive curio or Code of Light' : 'Only 5★ and 6★ heroes (Lv. 211+)'}>
        <CurioCard hero={hero} />
      </CollapsibleSection>
      </FadeView>) : null}
      {tab === 'soulfice' ? (<FadeView key="soulfice">
      <CollapsibleSection title="Soulfice" icon={Gem} subtitle="Soul stone: troop and hero boosts">
        <SoulficeCard hero={hero} />
      </CollapsibleSection>
      </FadeView>) : null}
      {tab === 'info' ? (<FadeView key="info2">


      {hero.audit ? (
        <>
          <CollapsibleSection title="Sources & notes" subtitle={`Where this data comes from · checked ${hero.audit.checkedOn}`} icon={ClipboardCheck} initiallyOpen={false}>
          <Card>
            {hero.notes ? <Text style={[type.body, { marginBottom: 6 }]}>{hero.notes}</Text> : null}
            {hero.audit.notes.map((n, i) => <Text key={i} style={[type.bodySecondary, { marginBottom: 6 }]}>{n}</Text>)}
            {hero.audit.sourceUrls.map((u) => (
              <Pressable key={u} onPress={() => { WebBrowser.openBrowserAsync(u).catch(() => undefined); }} accessibilityRole="link" hitSlop={4}>
                <Text style={[type.caption, { color: palette.cyan, marginTop: 4 }]} numberOfLines={1}>{u.replace(/^https:\/\//, '')}</Text>
              </Pressable>
            ))}
          </Card>
          </CollapsibleSection>
        </>
      ) : null}
      </FadeView>) : null}
      <CodexAsk records={[`hero:${hero.id}`, 'hero-bond', 'hero-promotion', 'curio']} />
      <ReportMistake subject={`Hero: ${hero.name}`} />
    </Screen>
  );
}
export default perProfile(HeroDetail);
