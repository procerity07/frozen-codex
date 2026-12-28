/**
 * The verification registry: permanent data keys (lib/contributions) whose value is verified and published in the app.
 * Generated from the app's own confirmed data, never typed by hand, so it holds no second copy of any number.
 * Shipped in the data pack, so a player's contribution is recognised as soon as the value is verified, without a new app.
 * Wiki data counts as verified (owner's rule).
 */
import { bondKey, dragonKey, enhanceKey } from '@/lib/contributions';
import type { BagDayKey } from '@/types/game';
import { bagDayLabels, bagItems } from './cycles';
import { ENHANCE_CONFIRMED, ENHANCE_WIKI } from './codexConfirmed';
import { events } from './events';
import { heroes } from './heroes';
import { bondGroups, bondLevels } from './heroSystems';
import { citadelLevels, dragonExpToLevel, gloryBuildings, research } from './progression';

const keys: string[] = [
  ...Object.entries(ENHANCE_CONFIRMED).flatMap(([kind, lv]) => Object.keys(lv).map((l) => enhanceKey(kind, Number(l)))),
  ...Object.entries(ENHANCE_WIKI).flatMap(([kind, lv]) => lv.map((l) => enhanceKey(kind, l))),
  ...bondLevels.map((b) => bondKey(b.level)),
  ...Object.keys(dragonExpToLevel).map((l) => dragonKey(Number(l))),
  ...citadelLevels.map((c) => `citadel.${c.level}.requirements`),
  ...heroes.filter((h) => h.match3Skill || h.marchSkills?.length || h.civilSkills?.length).map((h) => `hero.${h.id}.skills`),
  ...bondGroups.map((b) => `bondGroup.${b.id}`),
  // Research: verified (owner confirmed).
  ...research.categories.map((c) => `research.${c.id}.levels`),
  ...gloryBuildings.map((g) => `glory.${g.building.toLowerCase().replace(/[^a-z]+/g, '-')}.stat`),
  // A scoring day counts once none of its item points is still an estimate.
  ...(Object.keys(bagDayLabels) as BagDayKey[]).filter((d) => !bagItems.some((i) => i.points[d] && !i.verifiedDays?.includes(d)))
    .map((d) => `${d.startsWith('AL') ? 'aceLord' : 'armsRace'}.day${d.slice(2)}.points`),
  // Recurrence: every scheduled event whose week is known (not random, not an unconfirmed fortnight).
  ...events.filter((e) => e.days.length && e.cycleWeek !== 'Random' && !(e.fortnight && e.fortnight.anchorWeek === undefined)).map((e) => `${e.id}.recurrence`),
];

export const codexVerified: string[] = [...new Set(keys)].sort();
