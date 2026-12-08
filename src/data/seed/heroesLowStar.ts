import type { AcquisitionSource, CivilSkill, Element, Hero, HeroAuditField, HeroSkill, Match3Skill, Rarity, UnitType } from '@/types/game';

/**
 * 2-, 3- and 4-star heroes from the Puzzles & Chaos community wiki (Heroes, Infantry, Cavalry, Archer,
 * Civil and Hero Plaza pages), checked 2026-11-23 through search-engine extracts. Only facts the wiki
 * lists are included: no titles, combat roles or invented skills. Stat skills list the stat only;
 * per-level values are not verified unless quoted.
 */
const W = 'https://puzzles-chaos.fandom.com/wiki/';
const HEROES = `${W}Heroes`;
const PLAZA = `${W}Hero_Plaza`;
const UNIT_PAGE: Record<UnitType, string> = {
  Infantry: `${W}Infantry`, Cavalry: `${W}Cavalry`, Archer: `${W}Archer`, 'All-round': `${W}All-round`, Civil: `${W}Civil`,
};

const stat = (name: string): HeroSkill => ({ name, description: 'Troop stat bonus listed on the wiki. Value not verified.' });
const civil = (name: string, description = 'Listed on the wiki. Value not verified.', requirement = 'Unlock level not verified'): CivilSkill =>
  ({ name, description, requirement });

interface LowStarInput {
  name: string;
  element: Element;
  rarity: Rarity;
  unit: UnitType;
  sources: AcquisitionSource[];
  march?: string[];
  civil?: CivilSkill[];
  m3?: Match3Skill;
  /** false when the element was inferred from the wiki table layout rather than stated. */
  elementStated?: boolean;
  bonds?: string[];
  notes?: string[];
  pages?: string[];
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

function lowStar(i: LowStarInput): Hero {
  const verified: HeroAuditField[] = ['name', 'rarity', 'unitType', 'sources'];
  if (i.elementStated !== false) verified.push('element');
  if (i.march?.length) verified.push('marchSkills');
  if (i.civil?.length) verified.push('civilSkills');
  if (i.m3) verified.push('match3Skill');
  if (i.bonds?.length) verified.push('bondGroups');
  const id = slug(i.name);
  return {
    id,
    name: i.name,
    title: '',
    element: i.element,
    rarity: i.rarity,
    unitType: i.unit,
    role: '',
    marchSkills: (i.march ?? []).map(stat),
    civilSkills: i.civil ?? [],
    match3Skill: i.m3,
    sources: i.sources,
    bondGroups: i.bonds ?? [],
    notes: '',
    confidence: 'community',
    audit: {
      checkedOn: '2026-11-23',
      verified,
      sourceUrls: [HEROES, UNIT_PAGE[i.unit], ...(i.pages ?? []), `${W}${encodeURIComponent(i.name.replace(/ /g, '_'))}`],
      notes: [
        `Added from the wiki: ${i.rarity}-star ${i.element} ${i.unit}.`,
        ...(i.elementStated === false ? ['Element inferred from the wiki Heroes table layout; not stated on a hero page.'] : []),
        ...(i.notes ?? []),
      ],
    },
  };
}

const PLAZA_EPIC: AcquisitionSource[] = ['Hero Plaza', 'Epic Hero Covenant'];
const PLAZA_SUPERB: AcquisitionSource[] = ['Hero Plaza', 'Superb Hero Covenant'];

export const lowStarHeroes: Hero[] = [
  // ------------------------------ Fire ------------------------------
  {
    ...lowStar({ name: 'Baron', element: 'Fire', rarity: 2, unit: 'Archer', sources: ['Hero Plaza'], march: ['Archer DEF', 'Archer ATK'],
      civil: [{ name: 'Wood Output', description: 'In-game. 2★: +4% at +2, +6% at +3, +8% at +4, +10% at +5.', requirement: 'Active while owned (in-game)', stat: 'resourceOutput', unit: '%', tiers: { '2': [null, null, 4, 6, 8, 10] } }],
      m3: { name: 'Sundry Slashes', description: 'Deals 275% damage to the target (Rage Regen: Medium). Dauntless Courage (unlocks Lv. 11): ATK and DEF +8%. Values as shown in-game at +5.', charge: 'Medium', pattern: 'Single target', effects: ['ATK up', 'DEF up'] },
      notes: ['In-game (2026-11-25, Baron at +5): 2★ Fire Archer confirmed; Wood Output 4–10% (owned); Archer DEF (Lv. 11) and ATK (Lv. 31) 4–10%; two hero skills (2nd at Lv. 11).'] }),
    marchSkills: [
      { name: 'Archer DEF', description: '2★: +4% at +2, +6% at +3, +8% at +4, +10% at +5. Applies when the hero joins troop battle (in-game). Unlocks at Lv. 11.' },
      { name: 'Archer ATK', description: '2★: +4% at +2, +6% at +3, +8% at +4, +10% at +5. Applies when the hero joins troop battle (in-game). Unlocks at Lv. 31.' },
    ],
  },
  lowStar({ name: 'Lucia', element: 'Fire', rarity: 3, unit: 'Civil', sources: ['Hero Plaza', 'Superb Hero Covenant', 'Monsters', 'Monster Dens'], pages: [PLAZA],
    civil: [
      { name: 'Training Capacity', description: 'In-game. 3★: +200 at +2, +300 at +3, +400 at +4, +500 at +5 troops per training.', requirement: 'Active while owned (in-game)', unit: 'flat', tiers: { '3': [null, null, 200, 300, 400, 500] } },
      { name: 'Research Stone Cost', description: 'In-game. 3★: −40,000 at +2, −60,000 at +3, −80,000 at +4, −100,000 at +5 stone per research.', requirement: 'Unlocks at level 31 (in-game)', unit: 'flat', tiers: { '3': [null, null, -40000, -60000, -80000, -100000] } },
      { name: 'Research Iron Cost', description: 'In-game. 3★: −20,000 at +2, −30,000 at +3, −40,000 at +4, −50,000 at +5 iron per research.', requirement: 'Unlocks at level 71 (in-game)', unit: 'flat', tiers: { '3': [null, null, -20000, -30000, -40000, -50000] } },
    ],
    m3: { name: 'Fire Smash', description: 'Deals 316% damage to the target and Silences it for 4 rounds (Rage Regen: Medium). Leverage (unlocks Lv. 11): when hit, counterattacks for 125% of the damage taken for 4 rounds. Battle Mania (unlocks Lv. 31): ATK +10% and Heal Bonus +5%. Values as shown in-game at +2.', charge: 'Medium', pattern: 'Single target', effects: ['Silence', 'Counterattack', 'ATK up', 'Heal Bonus'] },
    notes: ['Sold for 50 points in the Hero Plaza point shop.', 'In-game (2026-11-25, Lucia at +2): 3★ Fire Civil confirmed; Training Capacity +200 to +500, Research Stone Cost −40k to −100k (Lv. 31), Research Iron Cost −20k to −50k (Lv. 71); three hero skills.'] }),
  lowStar({ name: 'Tulios', element: 'Fire', rarity: 3, unit: 'Civil', sources: ['Hero Plaza'], pages: [PLAZA],
    civil: [
      { name: 'Iron Gather Speed', description: 'In-game. 3★: +12% at +2, +18% at +3, +24% at +4, +30% at +5.', requirement: 'Active while owned (in-game)', stat: 'gatherSpeed', unit: '%', tiers: { '3': [null, null, 12, 18, 24, 30] } },
      { name: 'Hunt March Speed', description: 'In-game. 3★: +12% at +2, +18% at +3, +24% at +4, +30% at +5.', requirement: 'Unlocks at level 31 (in-game)', unit: '%', tiers: { '3': [null, null, 12, 18, 24, 30] } },
      { name: 'Hunt ATK Bonus', description: 'In-game. 3★: +12% at +2, +18% at +3, +24% at +4, +30% at +5.', requirement: 'Unlocks at level 71 (in-game)', unit: '%', tiers: { '3': [null, null, 12, 18, 24, 30] } },
    ],
    m3: { name: 'Penetrating Pike', description: 'Deals 174% damage to the target and adjacent enemies (Rage Regen: Medium). Charge of Honor (unlocks Lv. 11): depletes 16% Rage of the target and adjacent enemies. Spirit of Fighter (unlocks Lv. 31): DEF +10% and Rage Regen +5%. Values as shown in-game at +3.', charge: 'Medium', pattern: 'Target + adjacent', effects: ['Rage down', 'DEF up', 'Rage up'] },
    notes: ['In-game (2026-11-24, Tulios at +3): 3★ Fire Civil confirmed; Iron Gather Speed, Hunt March Speed (Lv. 31) and Hunt ATK Bonus (Lv. 71) all 12/18/24/30% (+2 to +5), active while owned; three hero skills.'] }),
  {
    ...lowStar({ name: 'Capos', element: 'Fire', rarity: 4, unit: 'Cavalry', sources: PLAZA_EPIC, pages: [PLAZA], march: ['Cavalry HP', 'Cavalry DEF', 'Cavalry ATK'],
      m3: { name: 'Override', description: 'Deals 196% damage to the target and adjacent enemies (Rage Regen: Medium). Explosion Fallout (unlocks Lv. 11): target and adjacent enemies ATK −28% for 5 rounds. Wild Alteration (unlocks Lv. 31): ATK +15% and Crit +8%. Battlefield Inspiration (unlocks Lv. 71): all allies gain 15% Rage. Values as shown in-game at +2.', charge: 'Medium', pattern: 'Target + adjacent', effects: ['ATK down', 'ATK up', 'Crit', 'Rage up'] },
      notes: ['In-game (2026-11-25, Capos at +2): 4★ Fire Cavalry confirmed; Cavalry HP/DEF/ATK 20/30/40/50% (+2 to +5), DEF unlocks at Lv. 31 and ATK at Lv. 131; four hero skills (Override 196% at +2).'] }),
    marchSkills: [
      { name: 'Cavalry HP', description: '4★: +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when he joins troop battle (in-game).' },
      { name: 'Cavalry DEF', description: '4★: +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when he joins troop battle (in-game). Unlocks at Lv. 31.' },
      { name: 'Cavalry ATK', description: '4★: +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when he joins troop battle (in-game). Unlocks at Lv. 131.' },
    ],
  },
  {
    ...lowStar({ name: 'Tooka', element: 'Fire', rarity: 4, unit: 'Infantry', sources: ['Hero Plaza', 'Epic Hero Covenant', 'Royal Shop'], march: ['Troop skill', 'Troop HP', 'Troop DEF', 'Troop ATK'],
      m3: { name: 'Warlord of Hellfire', description: 'Deals 149% damage to all enemies (Rage Regen: Slow). Dread Howl: enemies ATK −28% for 5 rounds. Retaliation: ATK +15% and Crit +8%. Commander-in-chief (unlocks Lv. 71): all allies ATK +34% for 5 rounds. Values as shown in-game at +2.', charge: 'Slow', pattern: 'All enemies', effects: ['ATK down', 'ATK up', 'Crit'] },
      notes: ['In-game (2026-11-23, Tooka at +2): 4★ Fire Infantry confirmed; troop skill 150% of troop ATK; Troop HP/DEF/ATK 6.4/9.6/12.8/16% (+2 to +5), Troop ATK unlocks at Lv. 131; four hero skills.'] }),
    marchSkills: [
      { name: 'Troop skill', description: 'Deals damage equal to 150% of troop ATK to the enemy (at +2, in-game).' },
      { name: 'Troop HP', description: '4★: +6.4% at +2, +9.6% at +3, +12.8% at +4, +16% at +5. Applies to all troops when he joins troop battle (in-game).' },
      { name: 'Troop DEF', description: '4★: +6.4% at +2, +9.6% at +3, +12.8% at +4, +16% at +5. Applies to all troops when he joins troop battle (in-game).' },
      { name: 'Troop ATK', description: '4★: +6.4% at +2, +9.6% at +3, +12.8% at +4, +16% at +5. Applies to all troops when he joins troop battle (in-game). Unlocks at Lv. 131.' },
    ],
  },
  // ------------------------------ Ice ------------------------------
  {
    ...lowStar({ name: 'Sophia', element: 'Ice', rarity: 2, unit: 'Cavalry', sources: ['Hero Plaza'], march: ['Cavalry DEF', 'Cavalry ATK'],
      civil: [{ name: 'Stone Output', description: 'In-game. 2★: +4% at +2, +6% at +3, +8% at +4, +10% at +5.', requirement: 'Active while owned (in-game)', stat: 'resourceOutput', unit: '%', tiers: { '2': [null, null, 4, 6, 8, 10] } }],
      m3: { name: 'Aqua Blessing', description: 'All allies DEF +30% and ATK +24% (Rage Regen: Medium). Mighty Torrent (unlocks Lv. 11): DEF +10% and Crit +6%. Values as shown in-game at +5.', charge: 'Medium', pattern: 'All allies', effects: ['DEF up', 'ATK up', 'Crit'] },
      notes: ['In-game (2026-11-25, Sophia at +5): 2★ Ice Cavalry confirmed; Stone Output 4–10% (owned); Cavalry DEF (Lv. 11) and ATK (Lv. 31) 4–10%; two hero skills (2nd at Lv. 11).'] }),
    marchSkills: [
      { name: 'Cavalry DEF', description: '2★: +4% at +2, +6% at +3, +8% at +4, +10% at +5. Applies when the hero joins troop battle (in-game). Unlocks at Lv. 11.' },
      { name: 'Cavalry ATK', description: '2★: +4% at +2, +6% at +3, +8% at +4, +10% at +5. Applies when the hero joins troop battle (in-game). Unlocks at Lv. 31.' },
    ],
  },
  {
    ...lowStar({ name: 'Ada', element: 'Ice', rarity: 3, unit: 'Infantry', sources: ['Hero Plaza'], pages: [PLAZA], march: ['Infantry HP', 'Infantry DEF', 'Infantry ATK'],
      m3: { name: 'Chilling Icicle', description: 'Deals 144% damage to the target (Rage Regen: Slow). Snow Wolf\'s Blood (unlocks Lv. 11): also hits 3 random enemies. Frosty Heart (unlocks Lv. 31): ATK +10% and Rage Regen +5%. Values as shown in-game at +4.', charge: 'Slow', pattern: 'Single target + 3 random', effects: ['ATK up', 'Rage up'] },
      notes: ['In-game (2026-11-25, Ada at +4): 3★ Ice Infantry confirmed; Infantry HP/DEF/ATK 10/15/20/25% (+2 to +5), DEF Lv. 31, ATK Lv. 71; three hero skills.'] }),
    marchSkills: [
      { name: 'Infantry HP', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when the hero joins troop battle (in-game).' },
      { name: 'Infantry DEF', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when the hero joins troop battle (in-game). Unlocks at Lv. 31.' },
      { name: 'Infantry ATK', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when the hero joins troop battle (in-game). Unlocks at Lv. 71.' },
    ],
  },
  {
    ...lowStar({ name: 'Axel', element: 'Ice', rarity: 3, unit: 'Infantry', sources: ['Hero Plaza'], pages: [PLAZA], march: ['Infantry DEF', 'Infantry ATK'],
      civil: [{ name: 'Food Gather Speed', description: 'In-game. 3★: +12% at +2, +18% at +3, +24% at +4, +30% at +5.', requirement: 'Active while owned (in-game)', stat: 'gatherSpeed', unit: '%', tiers: { '3': [null, null, 12, 18, 24, 30] } }],
      m3: { name: 'Thunder of Retribution', description: 'Deals 174% damage to the target and adjacent enemies and raises all allies\' ATK by 10% (Rage Regen: Medium). People of the Storm (unlocks Lv. 11): grants 10% Rage to him and adjacent allies. Warrior\'s Lineage (unlocks Lv. 31): DEF +10% and Rage Regen +5%. Values as shown in-game at +5.', charge: 'Medium', pattern: 'Target + adjacent', effects: ['ATK up', 'Rage up', 'DEF up'] },
      notes: ['In-game (2026-11-25, Axel at +5): 3★ Ice Infantry confirmed; Food Gather Speed 12–30% (owned); Infantry DEF (Lv. 31) and ATK (Lv. 71) 10–25%; three hero skills.'] }),
    marchSkills: [
      { name: 'Infantry DEF', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when the hero joins troop battle (in-game). Unlocks at Lv. 31.' },
      { name: 'Infantry ATK', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when the hero joins troop battle (in-game). Unlocks at Lv. 71.' },
    ],
  },
  {
    ...lowStar({ name: 'Andre', element: 'Ice', rarity: 4, unit: 'Infantry', sources: PLAZA_EPIC, pages: [PLAZA], march: ['Infantry DEF', 'Infantry ATK'],
      civil: [{ name: 'Food Output', description: 'In-game. 4★: +30% at +1, +40% at +2, +60% at +3, +80% at +4, +100% at +5.', requirement: 'Active while owned (in-game)', stat: 'resourceOutput', unit: '%', tiers: { '4': [null, 30, 40, 60, 80, 100] } }],
      m3: { name: 'Stellar Frost', description: 'Deals 149% damage to all enemies (Rage Regen: Medium). Cold Erosion (unlocks Lv. 11): drains 20% of enemies\' Rage. Glacial Warrior (unlocks Lv. 31): ATK, DEF and Heal Bonus +10%. Frosty Haze (unlocks Lv. 71): enemies\' Hit −20%. Values as shown in-game at +1.', charge: 'Medium', pattern: 'All enemies', effects: ['Rage down', 'ATK up', 'DEF up', 'Hit down'] },
      notes: ['In-game (2026-11-25, Andre at +1): 4★ Ice Infantry confirmed; Food Output 30–100% (owned); Infantry DEF (Lv. 31) and ATK (Lv. 131) 15/20/30/40/50%; four hero skills.'] }),
    marchSkills: [
      { name: 'Infantry DEF', description: '4★: +15% at +1, +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when he joins troop battle (in-game). Unlocks at Lv. 31.' },
      { name: 'Infantry ATK', description: '4★: +15% at +1, +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when he joins troop battle (in-game). Unlocks at Lv. 131.' },
    ],
  },
  {
    ...lowStar({ name: 'Odell', element: 'Ice', rarity: 4, unit: 'Civil', sources: ['Epic Hero Covenant', 'Monsters', 'Monster Dens'],
      march: ['Troop skill'],
      civil: [
        { name: 'Lord EXP Bonus', description: 'In-game. 4★: +12% at +2, +18% at +3, +24% at +4, +30% at +5.', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '4': [null, null, 12, 18, 24, 30] } },
        { name: 'Medical Tent Healing Speed', description: 'In-game. 4★: +8% at +2, +12% at +3, +16% at +4, +20% at +5.', requirement: 'Active while owned (in-game)', stat: 'healSpeed', unit: '%', tiers: { '4': [null, null, 8, 12, 16, 20] } },
        { name: 'Troop Capacity', description: 'In-game. 4★: +4,000 at +2, +6,000 at +3, +8,000 at +4, +10,000 at +5.', requirement: 'Active while owned (in-game)', stat: 'troopCap', unit: 'flat', tiers: { '4': [null, null, 4000, 6000, 8000, 10000] } },
      ],
      m3: { name: 'Blindside', description: 'Deals 178% damage to all enemies (Rage Regen: Slow). Wild Roar: enemies ATK −28% for 5 rounds. Forest Dominator: ATK +15% and Dodge +6%. Ice Blade: enemies DEF −44% for 5 rounds. Values as shown in-game at +2.', charge: 'Slow', pattern: 'All enemies', effects: ['ATK down', 'DEF down', 'ATK up', 'Dodge'] },
      notes: ['Monsters Lv. 10+ and Monster dens Lv. 8–9 per the wiki.', 'In-game (2026-11-23, Odell at +2): 4★ Ice Civil confirmed; troop skill 150% of troop ATK; civil skill tables (+2 to +5); four hero skills.'] }),
    marchSkills: [{ name: 'Troop skill', description: 'Deals damage equal to 150% of troop ATK to the enemy (at +2, in-game).' }],
  },
  {
    ...lowStar({ name: 'Viola', element: 'Ice', rarity: 4, unit: 'Infantry', sources: ['Hero Plaza'], march: ['Troop HP', 'Troop DEF', 'Troop ATK'],
      m3: { name: 'Frost Arrow', description: 'Deals 210% damage to the target and an adjacent enemy (Rage Regen: Medium). Ruthlessness (unlocks Lv. 11): dispels the target\'s buffs. Marksmanship (unlocks Lv. 31): ATK and Crit +10%. Family Honor (unlocks Lv. 71): allies\' Hit +5%. Values as shown in-game at +1.', charge: 'Medium', pattern: 'Target + 1 adjacent', effects: ['Dispel', 'ATK up', 'Crit', 'Hit up'] },
      notes: ['In-game (2026-11-25, Viola at +1): 4★ Ice Infantry confirmed; Troop HP/DEF/ATK (all troops) 4.8–16%, DEF Lv. 31, ATK Lv. 131; four hero skills.'] }),
    marchSkills: [
      { name: 'Troop HP', description: '4★: +4.8% at +1, +6.4% at +2, +9.6% at +3, +12.8% at +4, +16% at +5. Applies to all troops when she joins troop battle (in-game).' },
      { name: 'Troop DEF', description: '4★: +4.8% at +1, +6.4% at +2, +9.6% at +3, +12.8% at +4, +16% at +5. Applies to all troops when she joins troop battle (in-game). Unlocks at Lv. 31.' },
      { name: 'Troop ATK', description: '4★: +4.8% at +1, +6.4% at +2, +9.6% at +3, +12.8% at +4, +16% at +5. Applies to all troops when she joins troop battle (in-game). Unlocks at Lv. 131.' },
    ],
  },
  // ------------------------------ Nature ------------------------------
  {
    ...lowStar({ name: 'Luke', element: 'Nature', rarity: 2, unit: 'Infantry', sources: ['Hero Plaza'], march: ['Infantry DEF', 'Infantry ATK'],
      civil: [{ name: 'Food Output', description: 'In-game. 2★: +4% at +2, +6% at +3, +8% at +4, +10% at +5.', requirement: 'Active while owned (in-game)', stat: 'resourceOutput', unit: '%', tiers: { '2': [null, null, 4, 6, 8, 10] } }],
      m3: { name: 'Blast Fruit', description: 'Deals 120% damage to 3 random enemies (Rage Regen: Medium). Camouflage (unlocks Lv. 11): ATK and DEF +8%. Values as shown in-game at +5.', charge: 'Medium', pattern: 'Random x3', effects: ['ATK up', 'DEF up'] },
      notes: ['In-game (2026-11-25, Luke at +5): 2★ Nature Infantry confirmed; Food Output 4–10% (owned); Infantry DEF (Lv. 11) and ATK (Lv. 31) 4–10%; two hero skills (2nd at Lv. 11).'] }),
    marchSkills: [
      { name: 'Infantry DEF', description: '2★: +4% at +2, +6% at +3, +8% at +4, +10% at +5. Applies when the hero joins troop battle (in-game). Unlocks at Lv. 11.' },
      { name: 'Infantry ATK', description: '2★: +4% at +2, +6% at +3, +8% at +4, +10% at +5. Applies when the hero joins troop battle (in-game). Unlocks at Lv. 31.' },
    ],
  },
  {
    ...lowStar({ name: 'Gerolin', element: 'Nature', rarity: 3, unit: 'Infantry', sources: ['Hero Plaza', 'Superb Hero Covenant', 'Royal Shop', 'Arena Reward Chest'], pages: [PLAZA], march: ['Infantry DEF', 'Infantry ATK'],
      civil: [{ name: 'Food Gather Speed', description: 'In-game. 3★: +12% at +2, +18% at +3, +24% at +4, +30% at +5.', requirement: 'Active while owned (in-game)', stat: 'gatherSpeed', unit: '%', tiers: { '3': [null, null, 12, 18, 24, 30] } }],
      m3: { name: 'Wicked Grenade', description: 'Deals 132% damage to all enemies (Rage Regen: Medium). Debilitating Smoke (unlocks Lv. 11): drains 16% of the target\'s Rage. Firepower (unlocks Lv. 31): DEF +15% and Heal Bonus +8%. Values as shown in-game at +5.', charge: 'Medium', pattern: 'All enemies', effects: ['Rage down', 'DEF up', 'Heal Bonus'] },
      notes: ['In-game (2026-11-25): 3★ Nature Infantry confirmed; Food Gather Speed 12–30% (owned); Infantry DEF (Lv. 31) and ATK (Lv. 71) 10–25%; three hero skills.'] }),
    marchSkills: [
      { name: 'Infantry DEF', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when the hero joins troop battle (in-game). Unlocks at Lv. 31.' },
      { name: 'Infantry ATK', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when the hero joins troop battle (in-game). Unlocks at Lv. 71.' },
    ],
  },
  {
    ...lowStar({ name: 'Roger', element: 'Nature', rarity: 3, unit: 'Archer', sources: ['Hero Plaza'], pages: [PLAZA], march: ['Archer DEF', 'Archer ATK'],
      civil: [{ name: 'Wood Gather Speed', description: 'In-game. 3★: +12% at +2, +18% at +3, +24% at +4, +30% at +5.', requirement: 'Active while owned (in-game)', stat: 'gatherSpeed', unit: '%', tiers: { '3': [null, null, 12, 18, 24, 30] } }],
      m3: { name: 'Poisonous Swamp', description: 'Deals 174% damage to the target and adjacent enemies (Rage Regen: Medium). Grace of Forest (unlocks Lv. 11): all allies DEF +45%. Ranger\'s Blessing (unlocks Lv. 31): ATK and DEF +10%. Values as shown in-game at +3.', charge: 'Medium', pattern: 'Target + adjacent', effects: ['DEF up', 'ATK up'] },
      notes: ['In-game (2026-11-25): 3★ Nature Archer confirmed; Wood Gather Speed 12–30% (owned); Archer DEF (Lv. 31) and ATK (Lv. 71) 10–25%; three hero skills.'] }),
    marchSkills: [
      { name: 'Archer DEF', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when the hero joins troop battle (in-game). Unlocks at Lv. 31.' },
      { name: 'Archer ATK', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when the hero joins troop battle (in-game). Unlocks at Lv. 71.' },
    ],
  },
  {
    ...lowStar({ name: 'Cassandra', element: 'Nature', rarity: 4, unit: 'Civil', sources: ['Mesdi Portal'], march: ['Troop skill'],
      civil: [
        { name: 'Gather March Speed', description: 'In-game. 4★: +4% at Hero0, then +10% at +2, +13% at +3, +17% at +4, +21% at +5.', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '4': [4, null, 10, 13, 17, 21] } },
        { name: 'Hunt March Speed', description: 'In-game. 4★: +4% at Hero0, then +10% at +2, +13% at +3, +17% at +4, +21% at +5.', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '4': [4, null, 10, 13, 17, 21] } },
        { name: 'Troop Capacity', description: 'In-game. 4★: +2,000 at Hero0, then +4,000 at +2 up to +10,000 at +5.', requirement: 'Unlocks at level 131 (in-game)', stat: 'troopCap', unit: 'flat', tiers: { '4': [2000, null, 4000, 6000, 8000, 10000] } },
      ],
      m3: { name: 'Death Thorn', description: 'Deals 196% damage to the target and adjacent enemies (Rage Regen: Medium). Spiked Armor: all allies DEF +46% for 5 rounds. Heart of Nature: ATK +15% and Crit +8%. Primal Instinct: Dodge +20%. Values as shown in-game at Hero0.', charge: 'Medium', pattern: 'Target + adjacent', effects: ['DEF up', 'ATK up', 'Crit', 'Dodge'] },
      notes: ['Obtained from Mesdi Portal World II.', 'In-game (2026-11-23, Cassandra at Hero0): 4★ Nature Civil confirmed; troop skill 100% of troop ATK; Gather/Hunt March Speed 4% (Hero0), 10/13/17/21% (+2 to +5); Troop Capacity 2,000 (Hero0), 4,000–10,000 (Lv. 131); four hero skills.'] }),
    marchSkills: [{ name: 'Troop skill', description: 'Deals damage equal to 100% of troop ATK to the enemy (at Hero0, in-game).' }],
  },
  {
    ...lowStar({ name: 'Dolly', element: 'Nature', rarity: 4, unit: 'Archer', sources: PLAZA_EPIC, pages: [PLAZA], march: ['Troop skill', 'Archer HP', 'Archer DEF', 'Archer ATK'],
      m3: { name: "Nature's Cure", description: 'Restores 30% HP to all allies (Rage Regen: Medium). Eco Balance: dispels all buffs on enemies. Favor of Nature: ATK +15% and Crit +8%. Cosmos Blessing (unlocks Lv. 71): dispels all debuffs on allies. Values as shown in-game at +1.', charge: 'Medium', pattern: 'All allies', effects: ['Heal', 'Dispel', 'ATK up', 'Crit'] },
      notes: ['In-game (2026-11-23, Dolly at +1): 4★ Nature Archer confirmed; troop skill 120% of troop ATK; Archer HP/DEF/ATK 15/20/30/40/50% (+1 to +5), Archer ATK unlocks at Lv. 131; four hero skills.'] }),
    marchSkills: [
      { name: 'Troop skill', description: 'Deals damage equal to 120% of troop ATK to the enemy (at +1, in-game).' },
      { name: 'Archer HP', description: '4★: +15% at +1, +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when she joins troop battle (in-game).' },
      { name: 'Archer DEF', description: '4★: +15% at +1, +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when she joins troop battle (in-game).' },
      { name: 'Archer ATK', description: '4★: +15% at +1, +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when she joins troop battle (in-game). Unlocks at Lv. 131.' },
    ],
  },
  {
    ...lowStar({ name: 'Wallace', element: 'Nature', rarity: 4, unit: 'Infantry', sources: PLAZA_EPIC, pages: [PLAZA], march: ['Troop skill', 'Infantry HP', 'Infantry DEF', 'Infantry ATK'],
      m3: { name: 'Greatblade of Storm', description: 'Deals 300% damage to the target (Rage Regen: Fast). Keen Edge: the target takes 18% of ATK as Poison damage for 5 rounds. Heart of the Brave: ATK +15% and Rage Regen +8%. Freedom Fighter (unlocks Lv. 71): Dodge +20%. Values as shown in-game at +1.', charge: 'Fast', pattern: 'Single target', effects: ['Poison', 'ATK up', 'Rage up', 'Dodge'] },
      notes: ['In-game (2026-11-23, Wallace at +1): 4★ Nature Infantry confirmed; troop skill 120% of troop ATK; Infantry HP/DEF/ATK 15/20/30/40/50% (+1 to +5), Infantry ATK unlocks at Lv. 131; four hero skills.'] }),
    marchSkills: [
      { name: 'Troop skill', description: 'Deals damage equal to 120% of troop ATK to the enemy (at +1, in-game).' },
      { name: 'Infantry HP', description: '4★: +15% at +1, +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when he joins troop battle (in-game).' },
      { name: 'Infantry DEF', description: '4★: +15% at +1, +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when he joins troop battle (in-game).' },
      { name: 'Infantry ATK', description: '4★: +15% at +1, +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when he joins troop battle (in-game). Unlocks at Lv. 131.' },
    ],
  },
  lowStar({ name: 'Schubert', element: 'Nature', rarity: 4, unit: 'Civil', sources: ['Combination Event'],
    civil: [
      { name: 'Training Speed', description: 'In-game. 4★: +6% at +2, +9% at +3, +12% at +4, +15% at +5.', requirement: 'Unlock level not verified', stat: 'trainSpeed', unit: '%', tiers: { '4': [null, null, 6, 9, 12, 15] } },
      { name: 'Stone Output', description: 'In-game. 4★: +40% at +2, +60% at +3, +80% at +4, +100% at +5.', requirement: 'Unlock level not verified', stat: 'resourceOutput', unit: '%', tiers: { '4': [null, null, 40, 60, 80, 100] } },
      { name: 'Rally Size', description: 'In-game. 4★: +40,000 at +2, +60,000 at +3, +80,000 at +4, +100,000 at +5.', requirement: 'Unlock level not verified', unit: 'flat', tiers: { '4': [null, null, 40000, 60000, 80000, 100000] } },
    ],
    m3: { name: 'In the Spotlight', description: 'Deals 430% damage to the target (Rage Regen: Medium). Hat Trick: steals the target\'s buffs (not undispellable ones). Mystery Gift: transfers your debuffs to the enemy (not undispellable ones). Laser Focus: immune to Silence. Values as shown in-game at +5.', charge: 'Medium', pattern: 'Single target', effects: ['Buff steal', 'Debuff transfer', 'Silence immunity'] },
    notes: ['In-game (2026-11-25, Schubert at +5): 4★ Nature Civil confirmed; Training Speed 6/9/12/15%, Stone Output 40/60/80/100%, Rally Size 40k/60k/80k/100k (+2 to +5), all "own the hero"; four hero skills.'] }),
  {
    ...lowStar({ name: 'Ysera', element: 'Nature', rarity: 4, unit: 'Cavalry', sources: PLAZA_EPIC, march: ['Troop skill', 'Cavalry HP', 'Cavalry DEF', 'Cavalry ATK'],
      m3: { name: 'Vine Strike', description: 'Deals 186% damage to all enemies (Rage Regen: Medium). Guardian\'s Light: all allies +34% ATK for 5 rounds. Entangle: all enemies DEF −44% for 5 rounds. Nourish: all allies +24% Rage recovery for 5 rounds. Values as shown in-game at +4.', charge: 'Medium', pattern: 'All enemies', effects: ['ATK up', 'DEF down', 'Rage up'] },
      notes: ['In-game (2026-11-23, Ysera at +4): 4★ Nature Cavalry confirmed; troop skill 300% of troop ATK; Cavalry HP/DEF/ATK 20/30/40/50% (+2 to +5); four hero skills.'] }),
    marchSkills: [
      { name: 'Troop skill', description: 'Deals damage equal to 300% of troop ATK to the enemy (at +4, in-game).' },
      { name: 'Cavalry HP', description: '4★: +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when she joins troop battle (in-game).' },
      { name: 'Cavalry DEF', description: '4★: +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when she joins troop battle (in-game).' },
      { name: 'Cavalry ATK', description: '4★: +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when she joins troop battle (in-game).' },
    ],
  },
  // ------------------------------ Light ------------------------------
  lowStar({ name: 'Penny', element: 'Light', rarity: 2, unit: 'Civil', sources: ['Hero Plaza'],
    civil: [
      { name: 'Hunt March Speed', description: 'In-game. 2★: +4% at +2, +6% at +3, +8% at +4, +10% at +5.', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '2': [null, null, 4, 6, 8, 10] } },
      { name: 'Research Food Cost', description: 'In-game. 2★: −40,000 at +2, −60,000 at +3, −80,000 at +4, −100,000 at +5 food per research.', requirement: 'Unlocks at level 11', unit: 'flat', tiers: { '2': [null, null, -40000, -60000, -80000, -100000] } },
      { name: 'Research Wood Cost', description: 'In-game. 2★: −40,000 at +2, −60,000 at +3, −80,000 at +4, −100,000 at +5 wood per research.', requirement: 'Unlocks at level 31', unit: 'flat', tiers: { '2': [null, null, -40000, -60000, -80000, -100000] } },
    ],
    m3: { name: 'Group Insurance', description: 'Evens out damage taken among her and adjacent allies for 3 rounds (Rage Regen: Slow). United Front: DEF +8% and Rage Regen +5%. 2★ heroes have two hero skills.', charge: 'Slow', pattern: 'Self + adjacent', effects: ['Damage sharing', 'DEF up', 'Rage up'] },
    notes: ['In-game (2026-11-25, Penny at +5): 2★ Light Civil confirmed; Hunt March Speed 4–10%, Research Food and Wood Cost −40k to −100k (+2 to +5); two hero skills. 2★ rule: 2nd skill Lv. 11, 3rd Lv. 31.'] }),
  {
    ...lowStar({ name: 'Aemon', element: 'Light', rarity: 3, unit: 'Archer', sources: PLAZA_SUPERB, pages: [PLAZA], march: ['Troop skill', 'Archer HP', 'Archer DEF', 'Archer ATK'],
      m3: { name: 'Dawn Break', description: 'Deals 316% damage to the target (Rage Regen: Fast). Light Cone (unlocks Lv. 11): target Hit −32% for 4 rounds. Blessed Light (unlocks Lv. 31): ATK +10% and Crit +5%. Values as shown in-game at +2.', charge: 'Fast', pattern: 'Single target', effects: ['Hit down', 'ATK up', 'Crit'] },
      notes: ['In-game (2026-11-24, Aemon at +2): 3★ Light Archer confirmed; troop skill 150/200/300/500% of troop ATK (+2 to +5); Archer HP/DEF/ATK 10/15/20/25% (+2 to +5), Archer DEF unlocks at Lv. 31 and Archer ATK at Lv. 71; three hero skills.'] }),
    marchSkills: [
      { name: 'Troop skill', description: 'Deals damage equal to 150% of troop ATK at +2, 200% at +3, 300% at +4, 500% at +5 (in-game).' },
      { name: 'Archer HP', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when he joins troop battle (in-game).' },
      { name: 'Archer DEF', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when he joins troop battle (in-game). Unlocks at Lv. 31.' },
      { name: 'Archer ATK', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when he joins troop battle (in-game). Unlocks at Lv. 71.' },
    ],
  },
  {
    ...lowStar({ name: 'Hannah', element: 'Light', rarity: 3, unit: 'Cavalry', sources: PLAZA_SUPERB, pages: [PLAZA], march: ['Cavalry HP', 'Cavalry DEF', 'Cavalry ATK'],
      m3: { name: 'Valiant Throw', description: 'Deals 208% damage to the target and adjacent enemies (Rage Regen: Medium). Sparkling Flash (unlocks Lv. 11): when hit, she and adjacent allies counterattack for 125% of damage taken for 4 rounds. Follower of Light (unlocks Lv. 31): ATK +10% and Rage Regen +6%. Values as shown in-game at +5.', charge: 'Medium', pattern: 'Target + adjacent', effects: ['Counterattack', 'ATK up', 'Rage up'] },
      notes: ['In-game (2026-11-25, Hannah at +5): 3★ Light Cavalry confirmed; Cavalry HP/DEF/ATK 10/15/20/25% (+2 to +5); three hero skills.'] }),
    marchSkills: [
      { name: 'Cavalry HP', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when she joins troop battle (in-game).' },
      { name: 'Cavalry DEF', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when she joins troop battle (in-game). Unlocks at Lv. 31.' },
      { name: 'Cavalry ATK', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when she joins troop battle (in-game). Unlocks at Lv. 71.' },
    ],
  },
  {
    ...lowStar({ name: 'Christina', element: 'Light', rarity: 4, unit: 'Cavalry', sources: PLAZA_EPIC, pages: [PLAZA], march: ['Troop skill', 'Cavalry DEF', 'Cavalry ATK'],
      civil: [{ name: 'Stone Output', description: 'In-game. 4★: +40% at +2, +60% at +3, +80% at +4, +100% at +5.', requirement: 'Active while owned (in-game)', stat: 'resourceOutput', unit: '%',
        tiers: { '4': [null, null, 40, 60, 80, 100] } }],
      m3: { name: 'Blazing Blade', description: 'Deals 429% damage to the target (Rage Regen: Slow). Righteous Rage: all allies DEF +51% for 5 rounds. Descendant of Warlord: DEF +15% and Heal Bonus +8%. Divine Suppression: all allies ATK +10% for 5 rounds. Values as shown in-game at +5.', charge: 'Slow', pattern: 'Single target', effects: ['DEF up', 'ATK up', 'Heal Bonus'] },
      notes: ['In-game (2026-11-23, Christina at +5): 4★ Light Cavalry confirmed. Her skills are a 500% troop skill, Stone Output (civil, active while owned) and Cavalry DEF / ATK (military). This resolves the wiki conflict: she has one civil skill and two (not three) Cavalry stat skills.'] }),
    marchSkills: [
      { name: 'Troop skill', description: 'Deals damage equal to 500% of troop ATK to the enemy (at +5, in-game).' },
      { name: 'Cavalry DEF', description: '4★: +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when she joins troop battle (in-game).' },
      { name: 'Cavalry ATK', description: '4★: +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when she joins troop battle (in-game).' },
    ],
  },
  {
    ...lowStar({ name: 'Hanzo', element: 'Light', rarity: 4, unit: 'Archer', sources: PLAZA_EPIC, pages: [PLAZA], march: ['Troop skill', 'Archer DEF', 'Archer ATK'],
      civil: [{ name: 'Wood Output', description: 'In-game. 4★: +40% at +2, +60% at +3, +80% at +4, +100% at +5.', requirement: 'Active while owned (in-game)', stat: 'resourceOutput', unit: '%', tiers: { '4': [null, null, 40, 60, 80, 100] } }],
      m3: { name: 'Ultimate Thunderbolt', description: 'Deals 358% damage to the target (Rage Regen: Medium). Genjutsu: Bridling Anger (unlocks Lv. 11): depletes 25% of the target\'s Rage. Taijutsu: Repeated Struggles (unlocks Lv. 31): ATK +15% and Crit +8%. Ninjutsu: Blood Drain (unlocks Lv. 71): converts 75% of the damage dealt into HP. Values as shown in-game at +3.', charge: 'Medium', pattern: 'Single target', effects: ['Rage down', 'ATK up', 'Crit', 'Lifesteal'] },
      notes: ['In-game (2026-11-24, Hanzo at +3): 4★ Light Archer confirmed; troop skill 200% of troop ATK; Wood Output 40/60/80/100% (owned); Archer DEF (Lv. 31) and ATK (Lv. 131) 20/30/40/50% (+2 to +5); four hero skills.'] }),
    marchSkills: [
      { name: 'Troop skill', description: 'Deals damage equal to 200% of troop ATK to the enemy (at +3, in-game).' },
      { name: 'Archer DEF', description: '4★: +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when he joins troop battle (in-game). Unlocks at Lv. 31.' },
      { name: 'Archer ATK', description: '4★: +20% at +2, +30% at +3, +40% at +4, +50% at +5. Applies when he joins troop battle (in-game). Unlocks at Lv. 131.' },
    ],
  },
  // ------------------------------ Dark ------------------------------
  {
    ...lowStar({ name: 'Claudia', element: 'Dark', rarity: 3, unit: 'Cavalry', sources: ['Hero Plaza'], pages: [PLAZA], march: ['Troop skill', 'Cavalry DEF', 'Cavalry ATK'],
      civil: [{ name: 'Stone Gather Speed', description: 'In-game. 3★: +12% at +2, +18% at +3, +24% at +4, +30% at +5.', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '3': [null, null, 12, 18, 24, 30] } }],
      m3: { name: 'Night Lights', description: 'Restores 32% HP to all allies (Rage Regen: Fast). Potent Herb: grants 10% Rage to her and adjacent allies. Adrenaline: ATK and DEF +10%. Values as shown in-game at +5.', charge: 'Fast', pattern: 'All allies', effects: ['Heal', 'Rage up', 'ATK up', 'DEF up'] },
      notes: ['Sold for 50 points in the Hero Plaza point shop.', 'In-game (2026-11-23, Claudia at +5): 3★ Dark Cavalry confirmed; troop skill 500% of troop ATK; Stone Gather Speed 12/18/24/30% and Cavalry DEF/ATK 10/15/20/25% (+2 to +5); three hero skills.'] }),
    marchSkills: [
      { name: 'Troop skill', description: 'Deals damage equal to 500% of troop ATK to the enemy (at +5, in-game).' },
      { name: 'Cavalry DEF', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when she joins troop battle (in-game).' },
      { name: 'Cavalry ATK', description: '3★: +10% at +2, +15% at +3, +20% at +4, +25% at +5. Applies when she joins troop battle (in-game).' },
    ],
  },
];

/**
 * 5- and 6-star heroes added 2026-11-23 after they appeared in an in-game hero list; element, stars and
 * unit type match both the wiki Heroes table and the in-game cards. Only wiki-listed skills are included.
 */
export const addedHighStarHeroes: Hero[] = [
  {
    ...lowStar({ name: "Tamamo Mae", element: 'Dark', rarity: 6, unit: 'All-round', sources: ['Battle Pass'],
      march: ['Troop skill', 'Troop HP', 'Troop DEF', 'Troop ATK'],
      m3: { name: "Soul Blast", description: "Deals 650% damage to the target enemy. Hellfire Incineration (unlocks Lv.11): Enhanced Active Skill: Attacks the enemy with Fox Fire, dealing damage equal to 10% of target's max HP, capped at 100% of own ATK. Curse Emblem (unlocks Lv.31): Enhanced Active Skill: Reduces the target's Rage Gain Speed by 50% for 4 rounds. (Undispellable) Resurrection (unlocks Lv.71): Passive: Revives immediately upon death in battle, restoring 100% HP and Rage upon revival. Combat Mastery (unlocks 7\u2605): Increases Crit by 30%. (Chance to deal double damage when dealing damage). Rage Regen: Fast. (wiki; matches in-game, player-confirmed)", charge: 'Fast', pattern: 'See description', effects: [] },
      notes: ["From the wiki hero page (player-confirmed accurate, 2026-11-25)."] }),
    marchSkills: [
      { name: 'Troop skill', description: 'Deals damage equal to a share of troop ATK (wiki).' },
      { name: 'Troop HP', description: "6\u2605: 28.5/42.75/57/85/128/170/220/280/350% from Hero0 to +8; 7\u2605: 220/320/400/500% from +5 to +8. Applies when she joins troop battle (wiki)." },
      { name: 'Troop DEF', description: "6\u2605: 28.5/42.75/57/85/128/170/220/280/350% from Hero0 to +8; 7\u2605: 220/320/400/500% from +5 to +8. Applies when she joins troop battle (wiki). Unlocks at Lv. 31." },
      { name: 'Troop ATK', description: "6\u2605: 28.5/42.75/57/85/128/170/220/280/350% from Hero0 to +8; 7\u2605: 220/320/400/500% from +5 to +8. Applies when she joins troop battle (wiki). Unlocks at Lv. 131." },
    ],
  },
  lowStar({ name: "Zumera", element: 'Dark', rarity: 6, unit: 'Civil', sources: [],
    civil: [
      { name: 'Troop HP (Passive)', description: "Wiki, applies to all troops while you own her. 6\u2605: 10.5/15.5/21/31/41/64/82/120/200% from Hero0 to +8; 7\u2605: 80/102.5/150/250% from +5 to +8.", requirement: 'Active while owned (wiki)', unit: '%', tiers: {"6": [10.5, 15.5, 21.0, 31.0, 41.0, 64.0, 82.0, 120.0, 200.0], "7": [null, null, null, null, null, 80.0, 102.5, 150.0, 250.0]} },
      { name: 'Troop DEF (Passive)', description: "Wiki, applies to all troops while you own her. 6\u2605: 10.5/15.5/21/31/41/64/82/120/200% from Hero0 to +8; 7\u2605: 80/102.5/150/250% from +5 to +8.", requirement: 'Unlocks at level 31', unit: '%', tiers: {"6": [10.5, 15.5, 21.0, 31.0, 41.0, 64.0, 82.0, 120.0, 200.0], "7": [null, null, null, null, null, 80.0, 102.5, 150.0, 250.0]} },
      { name: 'Troop ATK (Passive)', description: "Wiki, applies to all troops while you own her. 6\u2605: 10.5/15.5/21/31/41/64/82/120/200% from Hero0 to +8; 7\u2605: 80/102.5/150/250% from +5 to +8.", requirement: 'Unlocks at level 131', unit: '%', tiers: {"6": [10.5, 15.5, 21.0, 31.0, 41.0, 64.0, 82.0, 120.0, 200.0], "7": [null, null, null, null, null, 80.0, 102.5, 150.0, 250.0]} },
    ],
    m3: { name: "Soul Devour", description: "Deals 640% damage to the target enemy. Evil Curse (unlocks Lv.11): Enhanced Active Skill: Inflicts Disrupted on the target for 3 rounds. When using Rage Skill (consuming Rage), the disrupted target will perform a special attack on a random ally. Foul Corruption (unlocks Lv.31): Enhanced Active Skill: Extends the duration of the Disrupted effect by 1 round. Demon Lord Lineage (unlocks Lv.71): Enhanced Active Skill: The Disrupted effect cannot be dispelled. Iron Will (unlocks 7\u2605): Increases Crit Res. by 30%. (Chance to take normal damage when receiving a critical hit). Rage Regen: Medium. (wiki; matches in-game, player-confirmed)", charge: 'Medium', pattern: 'See description', effects: [] },
    notes: ["From the wiki hero page (player-confirmed accurate, 2026-11-25); how to obtain not listed."] }),
  lowStar({ name: "Herukab", element: 'Light', rarity: 6, unit: 'Civil', sources: ['Battle Pass'],
    civil: [
      { name: 'Troop HP (Passive)', description: "Wiki, applies to all troops while you own him. 6\u2605: 10.5/15.5/21/31/41/64/82/120/200% from Hero0 to +8; 7\u2605: 80/102.5/150/250% from +5 to +8.", requirement: 'Active while owned (wiki)', unit: '%', tiers: {"6": [10.5, 15.5, 21.0, 31.0, 41.0, 64.0, 82.0, 120.0, 200.0], "7": [null, null, null, null, null, 80.0, 102.5, 150.0, 250.0]} },
      { name: 'Troop DEF (Passive)', description: "Wiki, applies to all troops while you own him. 6\u2605: 10.5/15.5/21/31/41/64/82/120/200% from Hero0 to +8; 7\u2605: 80/102.5/150/250% from +5 to +8.", requirement: 'Unlocks at level 31', unit: '%', tiers: {"6": [10.5, 15.5, 21.0, 31.0, 41.0, 64.0, 82.0, 120.0, 200.0], "7": [null, null, null, null, null, 80.0, 102.5, 150.0, 250.0]} },
      { name: 'Troop ATK (Passive)', description: "Wiki, applies to all troops while you own him. 6\u2605: 10.5/15.5/21/31/41/64/82/120/200% from Hero0 to +8; 7\u2605: 80/102.5/150/250% from +5 to +8.", requirement: 'Unlocks at level 131', unit: '%', tiers: {"6": [10.5, 15.5, 21.0, 31.0, 41.0, 64.0, 82.0, 120.0, 200.0], "7": [null, null, null, null, null, 80.0, 102.5, 150.0, 250.0]} },
    ],
    m3: { name: "Golden Tempest", description: "Deals 264% damage to all enemies. Radiant Light (unlocks Lv.11): Enhanced Active Skill: Reduces all enemies' Hit by 34% Divine Might (unlocks Lv.31): Enhanced Active Skill: Reduces all enemies' ATK by 35% Multistrike (unlocks Lv.71): Enhanced Active Skill: Attacks ass enemies once more, dealing equal damage. Combat Mastery (unlocks 7\u2605): Increases Crit by 30%. (Chance to deal double damage when dealing damage) Rage Regen: Medium. (wiki; matches in-game, player-confirmed)", charge: 'Medium', pattern: 'See description', effects: [] },
    notes: ["From the wiki hero page (player-confirmed accurate, 2026-11-25)."] }),
  {
    ...lowStar({ name: "Velosa", element: 'Nature', rarity: 5, unit: 'Infantry', sources: ['Royal Arms Race'],
      march: ['Troop skill', 'Infantry ATK', 'Archer ATK', 'Troop DEF'],
      m3: { name: "Spiritual Revelation", description: "Grants all allies +100% ATK for 5 rounds. Each subsequent use reduces the effect by 20%, to a minimum of +60% ATK. Withering Plague (unlocks Lv.11): Enhanced Active Skill: Reduces enemies' Heal Rate by 50% for 5 rounds. This effect cannot be dispelled. Calamity (unlocks Lv.31): Enhanced Active Skill: Dispels all buffs on enemies. Nature's Shelter (unlocks Lv.71): Enhanced Active Skill: Grants the caster +35% Dodge for 3 rounds. Unbending (unlocks 6\u2605): Increase Parry by 30%. (Chance to reduce received damage when attacked). Rage Regen: Fast. (wiki; matches in-game, player-confirmed)", charge: 'Fast', pattern: 'See description', effects: [] },
      notes: ["From the wiki hero page (player-confirmed accurate, 2026-11-25)."] }),
    marchSkills: [
      { name: 'Troop skill', description: 'Deals damage equal to a share of troop ATK (wiki).' },
      { name: 'Infantry ATK', description: "5\u2605: 20/30/40/60/90/120/150/200/250% from Hero0 to +8; 6\u2605: 150/220/280/350% from +5 to +8. Applies when she joins troop battle (wiki)." },
      { name: 'Archer ATK', description: "5\u2605: 20/30/40/60/90/120/150/200/250% from Hero0 to +8; 6\u2605: 150/220/280/350% from +5 to +8. Applies when she joins troop battle (wiki). Unlocks at Lv. 31." },
      { name: 'Troop DEF', description: "5\u2605: 20/30/40/60/90/120/150/200/250% from Hero0 to +8; 6\u2605: 150/220/280/350% from +5 to +8. Applies when she joins troop battle (wiki). Unlocks at Lv. 131." },
    ],
  },
  {
    ...lowStar({ name: 'Carrion', element: 'Dark', rarity: 6, unit: 'Infantry', sources: ['Covenant Hero Choice Card', 'Covenant of The Three Kings'],
      march: ['Infantry ATK', 'Cavalry ATK', 'Troop DEF', 'Troop HP'],
      m3: { name: 'Ruthless Strike', description: 'Deals 420% damage to the target and adjacent enemies (Rage Regen: Medium). Souls to the Sword: summons a Soul Guardian (10% of his ATK and HP, up to 3). Ominous Touch: Soul Guardian attacks may dispel one buff from the target. Savagery: ATK +5% per round, up to 80%. Combat Mastery (7★): Crit +30%. Values as shown in-game at 6★ +8.', charge: 'Medium', pattern: 'Target + adjacent', effects: ['Summon', 'Dispel', 'ATK up', 'Crit'] },
      notes: ['In-game (2026-11-25, 6★ +8, S3): 6★ Dark Infantry; Infantry ATK, Cavalry ATK, Troop DEF and Troop HP +500% at 7★ +8 (6★ table 57–350%). How to obtain him is not verified.'] }),
    marchSkills: [{ name: 'Infantry ATK', description: '6★ +2 to +8: 57/85/128/170/220/280/350%; 7★ +5 to +8: 220/320/400/500%. Applies when the hero joins troop battle (in-game).' }, { name: 'Cavalry ATK', description: '6★ +2 to +8: 57/85/128/170/220/280/350%; 7★ +5 to +8: 220/320/400/500%. Applies when the hero joins troop battle (in-game).' }, { name: 'Troop DEF', description: '6★ +2 to +8: 57/85/128/170/220/280/350%; 7★ +5 to +8: 220/320/400/500%. Applies when the hero joins troop battle (in-game). Applies to all troops.' }, { name: 'Troop HP', description: '6★ +2 to +8: 57/85/128/170/220/280/350%; 7★ +5 to +8: 220/320/400/500%. Applies when the hero joins troop battle (in-game). Applies to all troops.' }],
  },
  {
    ...lowStar({ name: 'Celeya', element: 'Light', rarity: 6, unit: 'Archer', sources: ['Legendary Hero Covenant S3'],
      march: ['Archer HP', 'Archer DEF', 'Archer ATK'],
      m3: { name: 'Divine Retribution', description: 'Deals 650% damage to the target enemy (Rage Regen: Medium). Judgment: if the target has buff effects, also attacks other enemies with buff effects for 325% damage. Intimidation: the target receives 100% less healing for 5 rounds (cannot be dispelled). Divine Might: attacks pierce DEF effects, including Defensive Stance, Dmg Down, Dmg Return, Skill Reflection and Dmg Share. Unbending (unlocks at 7★): immune to Silence and Rage reduction effects. Values as shown in-game at 6★ +3.', charge: 'Medium', pattern: 'Single target', effects: ['Damage', 'Healing down', 'Pierce', 'Silence immunity', 'Rage-reduction immunity'] },
      notes: ['In-game (2026-12-08, Celeya at 6★ +3, S3): 6★ Light Archer; troop skill 200% of troop ATK at +3; Archer HP, DEF and ATK +93% at +3 (6★ and 7★ tables); five hero skills (Unbending unlocks at 7★). Exclusive curio: Golden Holy Blade. A community guide (Nov 2026) lists the Legendary Hero Covenant S3 as the source; not checked in-game.'] }),
    marchSkills: [{ name: 'Troop skill', description: 'Deals damage equal to 200% of troop ATK to the enemy (at +3, in-game).' }, { name: 'Archer HP', description: '6★ +2 to +8: 63/93/123/192/240/360/600%; 7★ +5 to +8: 240/300/450/750%. Applies when the hero joins troop battle (in-game).' }, { name: 'Archer DEF', description: '6★ +2 to +8: 63/93/123/192/240/360/600%; 7★ +5 to +8: 240/300/450/750%. Applies when the hero joins troop battle (in-game).' }, { name: 'Archer ATK', description: '6★ +2 to +8: 63/93/123/192/240/360/600%; 7★ +5 to +8: 240/300/450/750%. Applies when the hero joins troop battle (in-game).' }],
  },
  {
    ...lowStar({ name: 'Grimhand', element: 'Ice', rarity: 6, unit: 'Infantry', sources: ['Legendary Hero Covenant S3'],
      march: ['Infantry HP', 'Infantry DEF', 'Infantry ATK'],
      m3: { name: "King's Sword", description: "Deals 390% damage to the target and adjacent enemies (Rage Regen: Medium). DEF Barrier: shields himself and adjacent allies, blocking incoming damage and skill effects for 2 rounds (cannot be dispelled). Ability Drain: restores a small amount of Rage to the shield's owner when the shield blocks damage or a skill effect. Glacial Domain: all Ice heroes gain 10% Rage Regen. Unbending (likely unlocks at 7★, as Celeya's does; not confirmed for him): Parry +30% (chance to reduce damage taken when attacked). Values as shown in-game at 7★ +5.", charge: 'Medium', pattern: 'Target + adjacent', effects: ['Damage', 'Shield', 'Rage up', 'Parry'] },
      notes: ["In-game (2026-12-08, Grimhand at 7★ +5, S3): 6★ Ice Infantry, can be promoted to 7★; troop skill 500% of troop ATK at 7★ +5; Infantry HP, DEF and ATK +240% at 7★ +5 (same 6★ and 7★ tables as Celeya); five hero skills. Exclusive curio: King's Sword. A community guide (Nov 2026) lists the Legendary Hero Covenant S3 as the source; not checked in-game."] }),
    marchSkills: [{ name: 'Troop skill', description: 'Deals damage equal to 500% of troop ATK to the enemy (at 7★ +5, in-game).' }, { name: 'Infantry HP', description: '6★ +2 to +8: 63/93/123/192/240/360/600%; 7★ +5 to +8: 240/300/450/750%. Applies when the hero joins troop battle (in-game).' }, { name: 'Infantry DEF', description: '6★ +2 to +8: 63/93/123/192/240/360/600%; 7★ +5 to +8: 240/300/450/750%. Applies when the hero joins troop battle (in-game).' }, { name: 'Infantry ATK', description: '6★ +2 to +8: 63/93/123/192/240/360/600%; 7★ +5 to +8: 240/300/450/750%. Applies when the hero joins troop battle (in-game).' }],
  },
  {
    ...lowStar({ name: 'Ocularion', element: 'Fire', rarity: 6, unit: 'Cavalry', sources: ['Legendary Hero Covenant S3'],
      march: ['Cavalry HP', 'Cavalry DEF', 'Cavalry ATK'],
      m3: { name: 'Deathly Gaze', description: 'Deals 650% damage to the target enemy (Rage Regen: Very Fast). Void Surge: deals 25% of ATK as True Damage on attack. Multistrike: deals another 25% of ATK as True Damage on attack when the target is below 50% HP. Elemental Affinity: ATK +20% for each Pyro (Fire) hero deployed, up to 100%. Combat Mastery: Crit +30%. Values as shown in-game at 7★ +7.', charge: 'Very Fast', pattern: 'Single target', effects: ['Damage', 'True Damage', 'ATK up', 'Crit'] },
      notes: ['In-game (2026-12-08, Ocularion at 7★ +7, S3): 6★ Fire Cavalry, can be promoted to 7★; troop skill 500% of troop ATK at 7★ +7; Cavalry HP, DEF and ATK +450% at 7★ +7 (same 6★ and 7★ tables as Celeya and Grimhand); five hero skills. Exclusive curio: Godslayer Oculus. A community guide (Nov 2026) lists the Legendary Hero Covenant S3 as the source; not checked in-game.'] }),
    marchSkills: [{ name: 'Troop skill', description: 'Deals damage equal to 500% of troop ATK to the enemy (at 7★ +7, in-game).' }, { name: 'Cavalry HP', description: '6★ +2 to +8: 63/93/123/192/240/360/600%; 7★ +5 to +8: 240/300/450/750%. Applies when the hero joins troop battle (in-game).' }, { name: 'Cavalry DEF', description: '6★ +2 to +8: 63/93/123/192/240/360/600%; 7★ +5 to +8: 240/300/450/750%. Applies when the hero joins troop battle (in-game).' }, { name: 'Cavalry ATK', description: '6★ +2 to +8: 63/93/123/192/240/360/600%; 7★ +5 to +8: 240/300/450/750%. Applies when the hero joins troop battle (in-game).' }],
  },
  lowStar({ name: 'Moleg', element: 'Fire', rarity: 5, unit: 'Civil', sources: [],
    civil: [
      { name: 'Troop HP (Passive)', description: 'In-game, applies to all troops once unlocked while you own him; +125% at +8 (5★ 12.8–94%, 6★ 40/51.2/75/125%).', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '5': [null, null, 12.8, 19.2, 25.6, 32, 40, 51.2, 94], '6': [null, null, null, null, null, 40, 51.2, 75, 125] } },
      { name: 'Troop DEF (Passive)', description: 'In-game, applies to all troops once unlocked while you own him; +125% at +8 (5★ 12.8–94%, 6★ 40/51.2/75/125%).', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '5': [null, null, 12.8, 19.2, 25.6, 32, 40, 51.2, 94], '6': [null, null, null, null, null, 40, 51.2, 75, 125] } },
      { name: 'Troop ATK (Passive)', description: 'In-game, applies to all troops once unlocked while you own him; +125% at +8 (5★ 12.8–94%, 6★ 40/51.2/75/125%).', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '5': [null, null, 12.8, 19.2, 25.6, 32, 40, 51.2, 94], '6': [null, null, null, null, null, 40, 51.2, 75, 125] } },
    ],
    m3: { name: 'Flame Strike', description: 'Deals 350% damage to the target and adjacent enemies (Rage skill). Lava Corrosion: Armor Shatter on the target and adjacent enemies, DEF −5% for 4 rounds, a further −5% each time they take damage, stacking up to 7 times (cannot be dispelled). Resolute: immune to Rage reduction. Blast Heart: self-detonates on death for 200% damage to all enemies. Values as shown in-game at +8.', pattern: 'Target + adjacent', effects: ['DEF down', 'Rage-reduction immunity', 'Death explosion'] },
    notes: ['In-game (2026-11-25, +8): 5★ Civil; Troop HP/DEF/ATK (Passive) +125% at +8, unlocking at Lv. 1 / 31 / 131; four hero skills. Element Fire (player-confirmed). How to obtain him is not verified.'] }),
  lowStar({ name: 'Estelle', element: 'Dark', rarity: 5, unit: 'Civil', sources: [],
    civil: [
      { name: 'Safe Resources', description: 'In-game. 5★: +2.4% at +2 up to +15% at +8; 6★: +7.5/9.6/11.2/20% from +5 to +8.', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '5': [null, null, 2.4, 3.6, 4.8, 6, 7.5, 9, 15], '6': [null, null, null, null, null, 7.5, 9.6, 11.2, 20] } },
      { name: 'Iron Output', description: 'In-game. 5★: +40% at +2 up to +250% at +8; 6★: +125/160/200/300% from +5 to +8.', requirement: 'Active while owned (in-game)', stat: 'resourceOutput', unit: '%', tiers: { '5': [null, null, 40, 60, 80, 100, 125, 150, 250], '6': [null, null, null, null, null, 125, 160, 200, 300] } },
      { name: 'Troop ATK (Passive)', description: 'In-game, applies to all troops while you own her. 5★: +16% at +2 up to +80% at +8; 6★: +50/70/85/150% from +5 to +8.', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '5': [null, null, 16, 24, 32, 40, 50, 65, 80], '6': [null, null, null, null, null, 50, 70, 85, 150] } },
    ],
    m3: { name: 'Soul Reaping', description: 'Deals 220% damage to all enemies (Rage Regen: Fast). Demon Suppression: all enemies ATK −34% for 4 rounds. Power of Fear: Lv. 2 Poison on all enemies for 4 rounds. Ruthless: ATK +15% and Crit +15%. Target Weakness (6★): Break +30%. Values as shown in-game at 6★ +8.', charge: 'Fast', pattern: 'All enemies', effects: ['ATK down', 'Poison', 'ATK up', 'Crit', 'Break'] },
    notes: ['In-game (2026-11-25, 6★ +8, S1): 5★ Dark Civil; Safe Resources, Iron Output and Troop ATK (Passive) tables. How to obtain her is not verified.'] }),
  lowStar({ name: 'Violette', element: 'Dark', rarity: 5, unit: 'Civil', sources: ['Timeless Recruitment', '2nd Anniversary Celebration'],
    civil: [
      { name: 'Troop HP (Passive)', description: 'In-game, applies to all troops while you own her. 5★: +12.8% at +2 up to +94% at +8; 6★: +40/51.2/75/125% from +5 to +8.', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '5': [null, null, 12.8, 19.2, 25.6, 32, 40, 51.2, 94], '6': [null, null, null, null, null, 40, 51.2, 75, 125] } },
      { name: 'Troop DEF (Passive)', description: 'In-game, applies to all troops while you own her. 5★: +12.8% at +2 up to +94% at +8; 6★: +40/51.2/75/125% from +5 to +8.', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '5': [null, null, 12.8, 19.2, 25.6, 32, 40, 51.2, 94], '6': [null, null, null, null, null, 40, 51.2, 75, 125] } },
      { name: 'Troop ATK (Passive)', description: 'In-game, applies to all troops while you own her. 5★: +12.8% at +2 up to +94% at +8; 6★: +40/51.2/75/125% from +5 to +8.', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '5': [null, null, 12.8, 19.2, 25.6, 32, 40, 51.2, 94], '6': [null, null, null, null, null, 40, 51.2, 75, 125] } },
    ],
    m3: { name: 'Dream Treasury', description: 'Deals 350% damage to the target and adjacent units (Rage Regen: Fast). Transposition: steals buffs from the target and nearby units and gives them to random allies. Sleight of Hand: can also steal undispellable buffs. Spatial Barrier: immune to Silence. Combat Mastery (6★): Crit +30%. Values as shown in-game at 6★ +8.', charge: 'Fast', pattern: 'Target + adjacent', effects: ['Buff steal', 'Silence immunity', 'Crit'] },
    notes: ['Obtained from Timeless Heroes Limited Recruitment (player-confirmed).', 'In-game (2026-11-25, 6★ +8, S2): 5★ Dark Civil; Troop HP/DEF/ATK (Passive) all troops.'] }),
  lowStar({ name: 'Infernal Tooka', element: 'Fire', rarity: 5, unit: 'Civil', sources: ['Abyss Dungeon'],
    civil: [
      { name: 'Troop HP (Passive)', description: 'In-game, applies to all troops while you own him. 5★: +12.8% at +2 up to +94% at +8; 6★: +40/51.2/75/125% from +5 to +8.', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '5': [null, null, 12.8, 19.2, 25.6, 32, 40, 51.2, 94], '6': [null, null, null, null, null, 40, 51.2, 75, 125] } },
      { name: 'Troop DEF (Passive)', description: 'In-game, applies to all troops while you own him. 5★: +12.8% at +2 up to +94% at +8; 6★: +40/51.2/75/125% from +5 to +8.', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '5': [null, null, 12.8, 19.2, 25.6, 32, 40, 51.2, 94], '6': [null, null, null, null, null, 40, 51.2, 75, 125] } },
      { name: 'Troop ATK (Passive)', description: 'In-game, applies to all troops while you own him. 5★: +12.8% at +2 up to +94% at +8; 6★: +40/51.2/75/125% from +5 to +8.', requirement: 'Active while owned (in-game)', unit: '%', tiers: { '5': [null, null, 12.8, 19.2, 25.6, 32, 40, 51.2, 94], '6': [null, null, null, null, null, 40, 51.2, 75, 125] } },
    ],
    m3: { name: 'Power Strike', description: 'Deals 530% damage to the enemy (Rage Regen: Fast). Lava Blast: also deals 25% of ATK as True Damage. Seal: the target receives 100% less healing for 4 rounds. Demon King\'s Body: immune to Rage reduction. Combat Mastery (6★): Crit +30%. Values as shown in-game at 6★ +8.', charge: 'Fast', pattern: 'Single target', effects: ['True damage', 'Heal block', 'Rage-reduction immunity', 'Crit'] },
    notes: ['A community guide (Nov 2026) lists Abyss Dungeon as a source (Contract Quest and season ranking); it identified the hero from the reward portrait. Not checked in-game.', 'A separate hero from the 4★ Tooka.', 'Obtained from Abyssal Expeditions and Contract Quests (player-confirmed).', 'In-game (2026-11-25, 6★ +8, S2): 5★ Fire Civil; Troop HP/DEF/ATK (Passive) all troops; four hero skills plus Combat Mastery.'] }),
  {
    ...lowStar({ name: 'Sodoma', element: 'Nature', rarity: 5, unit: 'Cavalry', sources: ['Hero Plaza', 'Mythic Hero Covenant', 'Timeless Recruitment', 'Recruit Trial'],
      march: ['Troop skill', 'Troop HP', 'Troop DEF', 'Troop ATK'],
      m3: { name: 'Wraith Spear', description: 'Deals 440% damage to the target (Rage Regen: Medium). Direwolf Raid: depletes 25% of the target\'s Rage. Savage Blessing: +20% Heal Bonus to her and adjacent allies for 5 rounds. Fenrir\'s Terror (unlocks Lv. 71): +35% ATK to her and adjacent allies for 5 rounds. Combat Mastery (unlocks at 6★): Crit +30%. Values as shown in-game at +1.', charge: 'Medium', pattern: 'Single target', effects: ['Rage down', 'Heal Bonus', 'ATK up', 'Crit'] },
      bonds: ['Octet Wanderers'], pages: [`${W}Hero_Bond`],
      notes: ['In-game (2026-11-23, Sodoma at +1): 5★ Nature Cavalry confirmed; troop skill 120% of troop ATK; Troop HP/DEF/ATK (all troops) table, Troop ATK unlocks at Lv. 131; five hero skills.'] }),
    marchSkills: [
      { name: 'Troop skill', description: 'Deals damage equal to 120% of troop ATK to the enemy (at +1, in-game).' },
      { name: 'Troop HP', description: '5★: +6.4% at Hero0, +9.6% at +1, then 12.8/19.2/25.6/32/40/51.2/94% from +2 to +8; 6★: 40/51.2/75/125% from +5 to +8. Applies to all troops when she joins troop battle (in-game).' },
      { name: 'Troop DEF', description: '5★: +6.4% at Hero0, +9.6% at +1, then 12.8/19.2/25.6/32/40/51.2/94% from +2 to +8; 6★: 40/51.2/75/125% from +5 to +8. Applies to all troops when she joins troop battle (in-game).' },
      { name: 'Troop ATK', description: '5★: +6.4% at Hero0, +9.6% at +1, then 12.8/19.2/25.6/32/40/51.2/94% from +2 to +8; 6★: 40/51.2/75/125% from +5 to +8. Applies to all troops when she joins troop battle (in-game). Unlocks at Lv. 131.' },
    ],
  },
  {
    ...lowStar({ name: 'Setemos', element: 'Dark', rarity: 5, unit: 'Civil', sources: ['Hero Plaza', 'Mythic Hero Covenant', 'Recruit Trial'],
      march: ['Troop skill'],
      civil: [
        { name: 'Safe Resources', description: 'In-game. 5★: +1.8% at +1, then 2.4/3.6/4.8/6/7.5/9/15% from +2 to +8; 6★: 7.5/9.6/11.2/20% from +5 to +8.', requirement: 'Active while owned (in-game)', unit: '%',
          tiers: { '5': [null, 1.8, 2.4, 3.6, 4.8, 6, 7.5, 9, 15], '6': [null, null, null, null, null, 7.5, 9.6, 11.2, 20] } },
        { name: 'Hunt ATK Bonus', description: 'In-game. 5★: +22.5% at +1, then 30/45/60/75/95/110/169% from +2 to +8; 6★: 95/120/135/225% from +5 to +8.', requirement: 'Active while owned (in-game)', unit: '%',
          tiers: { '5': [null, 22.5, 30, 45, 60, 75, 95, 110, 169], '6': [null, null, null, null, null, 95, 120, 135, 225] } },
        { name: 'Troop DEF (Passive)', description: 'In-game, applies to all troops while you own him. 5★: +12% at +1, then 16/24/32/40/50/65/80% from +2 to +8; 6★: 50/70/85/150% from +5 to +8.', requirement: 'Unlocks at level 131 (in-game)', unit: '%',
          tiers: { '5': [null, 12, 16, 24, 32, 40, 50, 65, 80], '6': [null, null, null, null, null, 50, 70, 85, 150] } },
      ],
      m3: { name: 'Shadow Assault', description: 'Deals 200% damage to the target and adjacent enemies (Rage Regen: Fast). Soul Devouring Staff: for 4 rounds, when he or adjacent allies are attacked he counterattacks with 100% of the damage received. Dark Blessing: immune to Stun. Underworld Protection (unlocks Lv. 71): the counterattack becomes 150%. Combat Mastery (unlocks at 6★): Crit +30%. Values as shown in-game at +1.', charge: 'Fast', pattern: 'Target + adjacent', effects: ['Counterattack', 'Stun immunity', 'Crit'] },
      bonds: ['Sanguine Serenade'], pages: [`${W}Hero_Bond`],
      notes: ['In-game (2026-11-23, Setemos at +1): 5★ Dark Civil confirmed; troop skill 120% of troop ATK; Safe Resources, Hunt ATK Bonus and Troop DEF (Passive, Lv. 131) tables for 5★ and 6★; five hero skills. Hunt ATK Bonus applies while owned (the wiki said it unlocks at level 31).'] }),
    marchSkills: [{ name: 'Troop skill', description: 'Deals damage equal to 120% of troop ATK to the enemy (at +1, in-game).' }],
  },
  {
    ...lowStar({ name: 'Tutanhet', element: 'Fire', rarity: 5, unit: 'Archer', sources: ['Mythic Hero Covenant', 'Timeless Recruitment', 'Recruit Trial', 'Monsters', 'Monster Dens'], pages: [PLAZA],
      march: ['Troop skill', 'Troop HP', 'Troop DEF', 'Troop ATK'],
      m3: { name: 'Arcane Flare', description: 'Deals 200% damage to 3 random enemies (Rage Regen: Medium). Petrifying Gaze: a chance to Paralyze the target for 3 rounds (Paralyzed enemies gain DEF +30% but cannot gain Rage). Elixir Poison: Poison damage to Paralyzed enemies for 3 rounds. Shield Corrosion (unlocks Lv. 71): reduces Paralyzed enemies\' DEF to 10%. Combat Mastery (unlocks at 6★): Crit +30%. Values as shown in-game at Hero0.', charge: 'Medium', pattern: 'Random x3', effects: ['Paralyze', 'Poison', 'DEF down', 'Crit'] },
      notes: ['Also sold for 1,000 points in the Hero Plaza point shop; shards drop from Monster den supply chests.', 'In-game (2026-11-23, Tutanhet at Hero0): 5★ Fire Archer confirmed; troop skill 100% of troop ATK; Troop HP/DEF/ATK (all troops) table, Troop ATK unlocks at Lv. 131; five hero skills.'] }),
    marchSkills: [
      { name: 'Troop skill', description: 'Deals damage equal to 100% of troop ATK to the enemy (at Hero0, in-game).' },
      { name: 'Troop HP', description: '5★: +6.4% at Hero0, +9.6% at +1, then 12.8/19.2/25.6/32/40/51.2/94% from +2 to +8; 6★: 40/51.2/75/125% from +5 to +8. Applies to all troops when he joins troop battle (in-game).' },
      { name: 'Troop DEF', description: '5★: +6.4% at Hero0, +9.6% at +1, then 12.8/19.2/25.6/32/40/51.2/94% from +2 to +8; 6★: 40/51.2/75/125% from +5 to +8. Applies to all troops when he joins troop battle (in-game).' },
      { name: 'Troop ATK', description: '5★: +6.4% at Hero0, +9.6% at +1, then 12.8/19.2/25.6/32/40/51.2/94% from +2 to +8; 6★: 40/51.2/75/125% from +5 to +8. Applies to all troops when he joins troop battle (in-game). Unlocks at Lv. 131.' },
    ],
  },
  {
    ...lowStar({ name: 'Sirona', element: 'Dark', rarity: 5, unit: 'Civil', sources: ['Timeless Recruitment', 'Recruit Trial', 'Trial Turret Shop'],
      march: ['Troop skill'],
      civil: [
        { name: 'Resource Gather Speed', description: 'In-game. 5★: +12% at +2 up to +75% at +8; 6★: +37.5% at +5 up to +100% at +8.', requirement: 'Active while owned (in-game)', stat: 'gatherSpeed', unit: '%',
          tiers: { '5': [null, null, 12, 18, 24, 30, 37.5, 45, 75], '6': [null, null, null, null, null, 37.5, 48, 56, 100] } },
        { name: 'Medical Tent Healing Speed', description: 'In-game. 5★: +12% at +2 up to +75% at +8; 6★: +37.5% at +5 up to +100% at +8.', requirement: 'Active while owned (in-game)', stat: 'healSpeed', unit: '%',
          tiers: { '5': [null, null, 12, 18, 24, 30, 37.5, 45, 75], '6': [null, null, null, null, null, 37.5, 48, 56, 100] } },
        { name: 'Troop Capacity', description: 'In-game. 5★: +8,000 at +2 up to +37,500 at +8; 6★: +25,000 at +5 up to +50,000 at +8.', requirement: 'Unlocks at level 131 (as listed on the wiki)', stat: 'troopCap', unit: 'flat',
          tiers: { '5': [null, null, 8000, 12000, 16000, 20000, 25000, 30000, 37500], '6': [null, null, null, null, null, 25000, 32000, 33000, 50000] } },
      ],
      m3: { name: 'Silent Moon', description: 'Restores 44% HP to all allies (Rage Regen: Medium). Crescent Blessing: all allies +24% Rage Regen for 6 rounds. Healing Moonlight: restores 2% HP per round for 6 rounds. Lunatus Nirvana: a chance to Revive on death, once per battle. Iron Will (unlocks at 6★): Crit Res. +30%. Values as shown in-game at +2.', charge: 'Medium', pattern: 'All allies', effects: ['Heal', 'Rage up', 'Heal over time', 'Revive', 'Crit Res.'] },
      bonds: ['Octet Wanderers'], pages: [`${W}Hero_Bond`, `${W}Troop_Capacity`],
      notes: ['In-game (2026-11-23, Sirona at +2): 5★ Dark Civil confirmed; troop skill 150% of troop ATK; Resource Gather Speed, Medical Tent Healing Speed and Troop Capacity tables for 5★ and 6★; five hero skills.'] }),
    marchSkills: [{ name: 'Troop skill', description: 'Deals damage equal to 150% of troop ATK to the enemy (at +2, in-game).' }],
  },
  {
    ...lowStar({ name: 'Isabella', element: 'Nature', rarity: 6, unit: 'Civil', sources: [],
      march: ['Troop skill'],
      civil: [
      { name: 'Troop HP (Passive)', description: 'In-game, applies to all troops while you own her. 6★: +15% at +1, +21% at +2 up to +200% at +8; 7★: +80% at +5 up to +250% at +8.', requirement: 'Active while owned (in-game)', unit: '%',
        tiers: { '6': [null, 15, 21, 31, 41, 64, 82, 120, 200], '7': [null, null, null, null, null, 80, 102.5, 150, 250] } },
      { name: 'Troop DEF (Passive)', description: 'In-game, applies to all troops while you own her. 6★: +15% at +1, +21% at +2 up to +200% at +8; 7★: +80% at +5 up to +250% at +8.', requirement: 'Active while owned (in-game)', unit: '%',
        tiers: { '6': [null, 15, 21, 31, 41, 64, 82, 120, 200], '7': [null, null, null, null, null, 80, 102.5, 150, 250] } },
      { name: 'Troop ATK (Passive)', description: 'In-game, applies to all troops while you own her. 6★: +15% at +1, +21% at +2 up to +200% at +8; 7★: +80% at +5 up to +250% at +8.', requirement: 'Active while owned (in-game)', unit: '%',
        tiers: { '6': [null, 15, 21, 31, 41, 64, 82, 120, 200], '7': [null, null, null, null, null, 80, 102.5, 150, 250] } },
      ],
      m3: { name: 'Blessing of Vitality', description: 'Restores 54% HP to all allies (Rage Regen: Medium). Blessing of Courage: all allies +100% ATK for 5 rounds. Blessing of Resolve: all allies +64% DEF for 5 rounds. Blessing of Faith: all allies +24% Rage recovery for 5 rounds. Blessing of Glory (unlocks at 7★): all allies +30% Crit for 5 rounds. Values as shown in-game at +1.', charge: 'Medium', pattern: 'All allies', effects: ['Heal', 'ATK up', 'DEF up', 'Rage up', 'Crit'] },
      notes: ['The wiki lists no acquisition method.', 'In-game (2026-11-23, Isabella at +1, S3 badge): 6★ Nature Civil confirmed; troop skill 120% of troop ATK at +1; Troop HP/DEF/ATK passives apply to all troops while owned (6★ and 7★ tables); five hero skills (Blessing of Vitality, Courage, Resolve, Faith, and Glory at 7★). She can be promoted to 7★; the 7★ rules are not in the app yet.'] }),
    marchSkills: [{ name: 'Troop skill', description: 'Deals damage equal to 120% of troop ATK to the enemy (at +1, in-game).' }],
  },
  {
    ...lowStar({ name: 'Lexis', element: 'Ice', rarity: 6, unit: 'Civil', sources: ['Evernight Frost Crown'],
      march: ['Troop skill'],
      civil: [
      { name: 'Troop HP (Passive)', description: 'In-game, applies to all troops while you own her. 6★: +21% at +2 up to +200% at +8; 7★: +80% at +5 up to +250% at +8.', requirement: 'Active while owned (in-game)', unit: '%',
        tiers: { '6': [null, null, 21, 31, 41, 64, 82, 120, 200], '7': [null, null, null, null, null, 80, 102.5, 150, 250] } },
      { name: 'Troop DEF (Passive)', description: 'In-game, applies to all troops while you own her. 6★: +21% at +2 up to +200% at +8; 7★: +80% at +5 up to +250% at +8.', requirement: 'Active while owned (in-game)', unit: '%',
        tiers: { '6': [null, null, 21, 31, 41, 64, 82, 120, 200], '7': [null, null, null, null, null, 80, 102.5, 150, 250] } },
      { name: 'Troop ATK (Passive)', description: 'In-game, applies to all troops while you own her. 6★: +21% at +2 up to +200% at +8; 7★: +80% at +5 up to +250% at +8.', requirement: 'Active while owned (in-game)', unit: '%',
        tiers: { '6': [null, null, 21, 31, 41, 64, 82, 120, 200], '7': [null, null, null, null, null, 80, 102.5, 150, 250] } },
      ],
      m3: { name: 'Ice Storm', description: 'Deals 264% damage to all enemies (Rage Regen: Medium). Frost Shock: icicle attacks stun enemies for 2 rounds. Frozen: frozen enemies become vulnerable and take guaranteed Crit damage for 2 rounds. Frozen Heart: Rage Regen +100% when her HP drops below 50%. Iron Will: Crit Res. +30%. Values as shown in-game at 7★ +8.', charge: 'Medium', pattern: 'All enemies', effects: ['Damage', 'Stun', 'Crit', 'Rage up', 'Crit Res.'] },
      notes: ['Released 2026-12-07 (S3).', 'In-game (2026-12-07, Lexis at 7★ +8): 6★ Ice Civil, can be promoted to 7★; troop skill 500% of troop ATK at +8; Troop HP/DEF/ATK passives apply to all troops while owned (6★ and 7★ tables match Isabella). Exclusive curio: Frostheart.', 'Obtained from the Evernight Frost Crown pass (7–20 Dec 2026): Lexis shards on the free track and more on the Laureate and Legendary Medal tracks. Frost Crown Shards for the pass come from daily quests (25 for finishing all dailies) and events such as the Frostcrown Trial.'] }),
    marchSkills: [{ name: 'Troop skill', description: 'Deals damage equal to 500% of troop ATK to the enemy (at 7★ +8, in-game).' }],
  },

];

