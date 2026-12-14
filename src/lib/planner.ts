import { cycleDays, royalArmsRace } from '@/data/seed';
import type { GameEvent, Weekday } from '@/types/game';
import { royalArmsRaceDays } from '@/lib/schedule';

const TAGS: Record<string, string[]> = {
  hero: ['hero', 'hero shard', 'omni', 'bond gift', 'recruit', 'timeless scroll'],
  build: ['build', 'construction', 'development'],
  research: ['research', 'development'],
  training: ['training', 'troops trained'],
  speedup: ['speedup'],
  stamina: ['stamina', 'ap'],
  draconic: ['draconic'],
  essence: ['essence', 'spinel', 'crystal', 'material'],
  rune: ['rune', 'holystone'],
  dragon: ['dragon'],
  totem: ['totem'],
  glory: ['glory'],
  curio: ['curio'],
  diamond: ['diamond'],
  kill: ['kill', 'duel moment'],
};

export function tagsFor(text: string): Set<string> {
  const t = text.toLowerCase();
  const out = new Set<string>();
  // Whole words only, so short keywords (e.g. 'ap') don't match inside other words.
  for (const [tag, kws] of Object.entries(TAGS)) if (kws.some((k) => new RegExp(`\\b${k}s?\\b`).test(t))) out.add(tag);
  return out;
}

export interface DoubleDipRow {
  weekday: Weekday;
  aceLord: string;
  allianceDuel: string;
  royal: { utc: string; theme: string }[];
  /** Categories both events mention. Keyword-based, so only a possible overlap, never confirmed. */
  shared: string[];
  advice: string;
}

/** Lines that describe what a player receives (rank prizes, phase chests), not what earns points.
 *  Left out of matching so a reward like Diamonds or Dragon items isn't read as a way to score. */
export const REWARD_LINE = /^(daily rank|total rank|rank|phases?|rewards?)\b/i;

const dayText = (eventId: string, weekday: Weekday) => {
  const d = cycleDays.find((c) => c.eventId === eventId)?.days.find((x) => x.weekday === weekday);
  return d ? { theme: d.theme, full: `${d.theme} ${d.scoring.filter((l) => !REWARD_LINE.test(l.trim())).join(' ')}` } : { theme: '—', full: '' };
};

/** `events` is the current event list (live data, including downloaded updates). */
export function doubleDipPlan(events: GameEvent[]): DoubleDipRow[] {
  const days: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return days.map((weekday) => {
    const al = dayText('ace-lord', weekday);
    // Daily mini-event on this weekday in Ace Lord weeks (e.g. Curio on Tuesday).
    const side = events.find((e) => e.category === 'Core Cycle' && e.id !== 'ace-lord' && e.id !== 'arms-race' && e.days.includes(weekday) && e.cycleWeek !== 'Arms Race');
    const sideTheme = side ? side.name.replace(' (Event)', '') : '—';
    const royalDay = royalArmsRaceDays(events).includes(weekday);
    const royal = royalDay ? royalArmsRace.flatMap((s) => s.themes.map((theme) => ({ utc: s.utc, theme }))) : [];
    const alTags = tagsFor(al.full);
    const sideTags = side ? tagsFor(`${side.name} ${side.summary}`) : new Set<string>();
    const shared = [...alTags].filter((t) => sideTags.has(t));
    const royalShared = royal.filter((r) => [...tagsFor(r.theme)].some((t) => alTags.has(t) || sideTags.has(t)));
    let advice: string;
    if (shared.length) advice = `Possible overlap: Ace Lord and ${sideTheme} both mention ${shared.join(', ')} today. Check the exact scoring in each event before spending.`;
    else if (side) advice = `Spend ${al.theme} items for Ace Lord; ${sideTheme} runs alongside today.`;
    else advice = `Spend ${al.theme} items for Ace Lord.`;
    if (royalShared.length) advice += ` May also count for Royal Arms Race if Royal Arms Race draws: ${royalShared.map((r) => `${r.theme} (${r.utc} UTC)`).join('; ')}.`;
    return { weekday, aceLord: al.theme, allianceDuel: sideTheme, royal, shared, advice };
  });
}
