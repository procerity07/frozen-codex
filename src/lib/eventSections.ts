/** Sorts an event's lines into the page tabs: Points (how to earn), Rewards, and Rules (everything else). */
// Explicit rules first: game mechanics, grades and trophy tables belong in Rules, not Rewards.
export const isRuleOnlyLine = (r: string) => /^(phase \d+: [A-Z][a-z]+ (and|can)|groups by|realm grade|trophies (for|when)|endorsement|league grade|registration|sign-up|schedule|battle slots|hold |to take part|week plan|a magnitude|you |each (fight|pass level|flip) |every chest|choose |select |free crystals|more ice picks|leftover|crystals from|a new round|one visit|diamond mines|scrolls also|rewards can still|the top 3)/i.test(r);
const REWARD_WORDS = /\b(rewards?|chests?|diamonds?|shards?|crystals?|essences?|speedups?|potions?|tickets?|cards?|puzzle pieces?|frames?|medallions?|books?|statues?)\b/i;
// Point tables by their heading ("Daily quests …:", "Day 2 Rune points:") are never rewards, even if they mention speedups.
const isPointsHead = (r: string) => /^[^:]{0,70}\b(quests?|points?|pts|score)\b[^:]*:/i.test(r) && !/\b(rewards?|realm quests)\b/i.test(r.split(':')[0]!);
export const isRewardLine = (r: string) => !isRuleOnlyLine(r) && !isPointsHead(r) && /\d/.test(r) && (/^[^:]{0,70}\b(rewards?|realm quests|phases?|trophy|spoil)\b[^:]*:/i.test(r) || (REWARD_WORDS.test(r) && /\d[\d,]*\s*(x|×)?\s*[A-Za-z★-]/.test(r)));
// A points table: its heading mentions points or score, it gives "N points" for an action, or points per stronghold.
export const isEarnLine = (r: string) => !isRewardLine(r) && !/^(phase \d+: [A-Z]|registration|sign-up|schedule|battle slots|league grade|groups by|realm grade|trophies)/i.test(r) && /\d/.test(r) && (isPointsHead(r) || /^[^:]{0,60}\b(points?|pts|score)\b[^:]*:/i.test(r) || /^day \d[^:]*points/i.test(r) || /\d[\d,]*\s*(points|pts)\b/i.test(r) || /=\s*\d/.test(r) || /first control \d/i.test(r) || /^points \(/i.test(r));

export const isRuleLine = (r: string) => !isEarnLine(r) && !isRewardLine(r);
