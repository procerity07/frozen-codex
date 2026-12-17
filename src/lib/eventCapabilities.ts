/**
 * What one event page can honestly show, worked out from the event record and the existing data tables.
 * Nothing here adds information: it only decides which views have something real in them, so the page never
 * shows an empty tab, a calculator that doesn't apply, or a stage list the event doesn't have.
 * Works for any event record, including ones delivered by a data update with no special code.
 */
import type { EventCurrency, GameEvent, PhaseReward, RoyalArmsRaceSlot, Weekday } from '@/types/game';
import { ACE_LORD_DAYS_LIKE_DAY1, aceLordDayPhases, aceLordPhases, armsRaceDayPhases, armsRacePhases, cycleDays, eventCurrencies, royalArmsRace } from '@/data/seed';
import { isEarnLine, isRewardLine } from '@/lib/eventSections';
import { cleanSourceNotes } from '@/lib/text';
import { isAllianceTimed } from '@/lib/allianceTimes';
import { guidesForEvent } from '@/lib/library';
import { hasBattleFacts } from '@/lib/battleFacts';
import { utcWeekStart, WEEKDAYS } from '@/lib/time';

export type EventTab = 'overview' | 'scoring' | 'rewards' | 'strategy' | 'planner';
export const TAB_LABEL: Record<EventTab, string> = { overview: 'Overview', scoring: 'Scoring', rewards: 'Rewards', strategy: 'Strategy', planner: 'Planner' };

export interface EventStage {
  /** Stable id used in links (?stage=4) and saved scores. */
  key: string;
  /** 1-based position in the event (day or slot number). */
  n: number;
  label: string;
  /** Short theme for the stage pill, full theme in the content. */
  short: string;
  theme: string;
  weekday?: Weekday;
  scoring: string[];
  /** The stage's phase and rank reward lines (Ace Lord lists them with the day). */
  rewardLines: string[];
  /** Royal Arms Race: the themes a slot can draw (random in-game). */
  themes?: string[];
  utc?: string;
  /** Stages that are scored together share one score key (Arms Race Sat + Sun is one race). */
  scoreKey: string;
}

export type CalculatorKind = 'AL' | 'AR' | 'COL' | 'RE';

export interface EventCaps {
  ev: GameEvent;
  stageKind: 'day' | 'slot' | null;
  stages: EventStage[];
  earn: string[];
  rewardRules: string[];
  plain: string[];
  currencies: EventCurrency[];
  calculator: CalculatorKind | null;
  /** Points thresholds per stage, only where they are recorded (Ace Lord and Arms Race phases). */
  milestones: ((stage: EventStage) => { phases: PhaseReward[]; exact: boolean }) | null;
  allianceTimed: boolean;
  random: boolean;
  /** The schedule depends on the player's realm week (Ace Lord / Arms Race weeks or a 4-week rotation). */
  cycleDependent: boolean;
  battleFacts: boolean;
  guideCount: number;
  hasRewards: boolean;
  tabs: EventTab[];
}

const shortTheme = (t: string) => t.replace(/\s*\(.*\)\s*/g, '').trim();
// Ace Lord's day lists end with its phase and rank tables; those belong to Rewards, not Scoring.
const isStageRewardLine = (l: string) => /^(Phases|Daily rank|Total rank)/i.test(l);

function stagesFor(ev: GameEvent): { kind: EventCaps['stageKind']; stages: EventStage[] } {
  const days = cycleDays.find((c) => c.eventId === ev.id)?.days;
  if (days?.length) {
    return {
      kind: 'day',
      stages: days.map((d) => ({
        key: String(d.day), n: d.day, label: `Day ${d.day}`, short: shortTheme(d.theme), theme: d.theme, weekday: d.weekday,
        scoring: d.scoring.filter((l) => !isStageRewardLine(l)),
        rewardLines: d.scoring.filter(isStageRewardLine),
        // Arms Race Saturday and Sunday are one Consume Diamond race.
        scoreKey: ev.id === 'arms-race' && d.day >= 6 ? '6' : String(d.day),
      })),
    };
  }
  if (ev.id === 'royal-arms-race') {
    return { kind: 'slot', stages: royalArmsRace.map((s: RoyalArmsRaceSlot) => ({ key: String(s.slot), n: s.slot, label: `Slot ${s.slot}`, short: s.utc.split('–')[0]! + ' UTC', theme: `${s.utc} UTC`, utc: s.utc, scoring: [], rewardLines: [], themes: s.themes, scoreKey: String(s.slot) })) };
  }
  return { kind: null, stages: [] };
}

const CALC: Record<string, CalculatorKind> = { 'ace-lord': 'AL', 'arms-race': 'AR', 'conquest-of-lords': 'COL', 'realm-expedition': 'RE' };

export function eventCapabilities(ev: GameEvent): EventCaps {
  // Top-% rank tables are left out, except Arms Race: its rank rewards are the only source of the Ace Hero cards.
  const isRankReward = (r: string) => ev.id !== 'arms-race' && /top \d+(\.\d+)?%/i.test(r);
  const rules = (ev.rules ?? []).map(cleanSourceNotes).filter((r) => r && !isRankReward(r));
  const earn = rules.filter(isEarnLine);
  const rewardRules = rules.filter(isRewardLine);
  const plain = rules.filter((r) => !isEarnLine(r) && !isRewardLine(r));
  const { kind, stages } = stagesFor(ev);
  const currencies = eventCurrencies.filter((c) => c.eventId === ev.id);
  const calculator = CALC[ev.id] ?? null;
  const milestones: EventCaps['milestones'] = ev.id === 'ace-lord'
    ? (s) => ({ phases: [1, 2, 3, 4, 5, 6].map((n) => (aceLordDayPhases[s.n] ?? aceLordPhases).find((p) => p.phase === n) ?? { phase: n, points: 0, reward: '' }), exact: !!aceLordDayPhases[s.n] || ACE_LORD_DAYS_LIKE_DAY1.includes(s.n) })
    : ev.id === 'arms-race'
      ? (s) => ({ phases: armsRaceDayPhases[Number(s.scoreKey)] ?? armsRacePhases, exact: !!armsRaceDayPhases[Number(s.scoreKey)] })
      : null;
  const battleFacts = hasBattleFacts(ev.name);
  const guideCount = guidesForEvent(ev.id).length;
  const hasRewards = !!(ev.rewardGroups?.length || rewardRules.length || ev.rewards?.length || milestones);
  const hasScoring = earn.length > 0 || stages.some((s) => s.scoring.length > 0);
  const hasStrategy = !!(ev.tips?.length || plain.length || battleFacts || guideCount || currencies.length);
  const tabs: EventTab[] = ['overview'];
  if (hasScoring) tabs.push('scoring');
  if (hasRewards) tabs.push('rewards');
  if (hasStrategy) tabs.push('strategy');
  if (calculator) tabs.push('planner');
  return {
    ev, stageKind: kind, stages, earn, rewardRules, plain, currencies, calculator, milestones,
    allianceTimed: isAllianceTimed(ev.id),
    random: ev.cycleWeek === 'Random' || (!ev.days?.length && !ev.window),
    cycleDependent: ev.cycleWeek === 'Ace Lord' || ev.cycleWeek === 'Arms Race' || !!ev.rotationWeek,
    battleFacts, guideCount, hasRewards, tabs,
  };
}

/** The stage that is on now, or null when the event isn't live (never guessed for a finished or future run). */
export function currentStage(caps: EventCaps, now: Date, live: boolean): EventStage | null {
  if (!live || !caps.stages.length) return null;
  if (caps.stageKind === 'slot') {
    const h = now.getUTCHours();
    return caps.stages[h < 8 ? 0 : h < 16 ? 1 : 2] ?? null;
  }
  const wd = WEEKDAYS[(now.getUTCDay() + 6) % 7];
  return caps.stages.find((s) => s.weekday === wd) ?? null;
}

/** Which run of the event a saved score belongs to: the UTC week for weekly events, the day for one-day slots. */
export function occurrenceKey(caps: EventCaps, now: Date): string {
  if (caps.stageKind === 'slot') return now.toISOString().slice(0, 10);
  return utcWeekStart(now).toISOString().slice(0, 10);
}

export const progressKey = (caps: EventCaps, now: Date, stage: EventStage | null) => `${caps.ev.id}:${occurrenceKey(caps, now)}:${stage?.scoreKey ?? 'all'}`;

/** Milestones reached, next one and points still needed. Rewards reached are eligible, not claimed. */
export function milestoneProgress(score: number, phases: PhaseReward[]) {
  const known = phases.filter((p) => p.points > 0).sort((a, b) => a.points - b.points);
  const s = Number.isFinite(score) && score > 0 ? Math.floor(score) : 0;
  const reached = known.filter((p) => s >= p.points);
  const next = known.find((p) => s < p.points) ?? null;
  const prevPts = reached.length ? reached[reached.length - 1]!.points : 0;
  return {
    score: s, reached, next,
    remaining: next ? next.points - s : 0,
    ratio: next ? Math.max(0, Math.min(1, (s - prevPts) / (next.points - prevPts))) : known.length ? 1 : 0,
    unknown: phases.length - known.length,
  };
}
