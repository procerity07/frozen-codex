/**
 * The War Council: what to use now, save, or prepare, from verified structured data only (no AI service).
 * Sources: this week's cycle bag-item points per day (eventPrep) and the event schedule.
 *
 *  USE NOW  the item scores today and no later day this cycle scores it higher (per unit).
 *  SAVE     a later day this cycle scores the same item higher, or it scores only later.
 *  PREPARE  an event starts at the next reset.
 *  UNKNOWN  the point values are estimates, so no firm advice is given.
 *
 * Points per unit are compared for the same item only. The engine never says "spend" just because an event
 * accepts an item: an item counts for points while still doing its normal job, and goals that need the same
 * item are flagged so the player decides.
 */
import type { BagDayKey, BagItem, Confidence, GameEvent } from '@/types/game';
import type { EventPrep } from './eventPrep';

export type CouncilKind = 'use' | 'save' | 'prepare' | 'unknown';
export interface CouncilItem {
  id: string; kind: CouncilKind; subject: string; action: string; why: string;
  event: { id: string; name: string }; when?: string; status: 'Verified' | 'Community' | 'Estimate'; href: string;
}

const STATUS: Record<Confidence, CouncilItem['status']> = { verified: 'Verified', community: 'Community', estimate: 'Estimate' };
const fmt = (n: number) => n.toLocaleString('en-US');

function status(item: BagItem, key: BagDayKey): CouncilItem['status'] {
  return item.verifiedDays?.includes(key) ? 'Verified' : STATUS[item.confidence];
}

export interface CouncilInput { prep: EventPrep; tomorrowStarts: GameEvent[]; goalGroups?: Set<BagItem['group']> }

export function buildCouncil({ prep, tomorrowStarts, goalGroups }: CouncilInput): CouncilItem[] {
  const out: CouncilItem[] = [];
  const ev = { id: prep.eventId, name: prep.event };
  const href = `/event/${prep.eventId}`;
  const todayKey = prep.today?.key;
  const items = new Map<string, BagItem>();
  for (const d of [prep.today, ...prep.later]) for (const it of d?.items ?? []) items.set(it.id, it);

  for (const it of [...items.values()].sort((a, b) => a.id.localeCompare(b.id))) {
    const today = todayKey ? it.points[todayKey] ?? 0 : 0;
    const best = prep.later.map((d) => ({ d, p: it.points[d.key] ?? 0 })).filter((x) => x.p > 0).sort((a, b) => b.p - a.p || a.d.day - b.d.day)[0];
    const goalNote = goalGroups?.has(it.group) ? ' You also have goals that use this, so only use what you can spare.' : '';
    if (it.confidence === 'estimate' && !it.verifiedDays?.length) {
      out.push({ id: `unknown:${it.id}`, kind: 'unknown', subject: it.label, action: 'Check before using', why: 'The point values for this item are estimates, so there is no firm advice yet.', event: ev, status: 'Estimate', href });
      continue;
    }
    // Advice rests on the specific day's value: if that value is only an estimate, say so instead of advising.
    const keyDay = today > 0 && (!best || best.p <= today) ? todayKey : best?.d.key;
    if (keyDay && status(it, keyDay) === 'Estimate') {
      out.push({ id: `unknown:${it.id}`, kind: 'unknown', subject: it.label, action: 'Check before using', why: 'The point value for this day is an estimate, so there is no firm advice yet.', event: ev, status: 'Estimate', href });
      continue;
    }
    if (today > 0 && (!best || best.p <= today)) {
      out.push({ id: `use:${it.id}:${todayKey}`, kind: 'use', subject: it.label, action: `Scores ${fmt(today)} per ${it.unit} today`,
        why: `${best ? `Later days this cycle score it the same or less (best ${fmt(best.p)}).` : 'No later day this cycle scores it.'}${goalNote}`, event: ev, when: `Day ${prep.today!.day} · ${prep.today!.label}`, status: status(it, todayKey!), href });
    } else if (best) {
      out.push({ id: `save:${it.id}:${best.d.key}`, kind: 'save', subject: it.label, action: `Save for Day ${best.d.day}`,
        why: today > 0 ? `Scores ${fmt(today)} per ${it.unit} today but ${fmt(best.p)} on Day ${best.d.day} (${best.d.label}).` : `Scores ${fmt(best.p)} per ${it.unit} on Day ${best.d.day} (${best.d.label}).`,
        event: ev, when: `Day ${best.d.day} · ${best.d.label}`, status: status(it, best.d.key), href });
    }
  }
  for (const e of tomorrowStarts) {
    out.push({ id: `prep:${e.id}`, kind: 'prepare', subject: e.name, action: 'Starts at the next daily reset', why: e.summary || 'Open the event for its rules.', event: { id: e.id, name: e.name }, when: 'Tomorrow', status: STATUS[e.confidence], href: `/event/${e.id}` });
  }
  const order: Record<CouncilKind, number> = { use: 0, save: 1, prepare: 2, unknown: 3 };
  return out.sort((a, b) => order[a.kind] - order[b.kind] || a.id.localeCompare(b.id));
}

export const COUNCIL_LABEL: Record<CouncilKind, string> = { use: 'Use now', save: 'Save', prepare: 'Prepare', unknown: 'Unknown' };
