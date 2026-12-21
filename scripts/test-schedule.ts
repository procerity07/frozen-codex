/* Realm Expedition runs every Arms Race week (every two weeks), never in Ace Lord week. Run: npx tsx scripts/test-schedule.ts */
import { events } from '../src/data/seed';
import { eventsOn, isEventOn, scheduleCertainty, upcomingEventStarts } from '../src/lib/schedule';
import { codexRequests } from '../src/data/seed/codexRequests';
import { buildFocus } from '../src/lib/homeFocus';
import { validateEvent } from '../src/db/ota-parse';
import type { GameEvent } from '../src/types/game';
const codexRequestsFor = (e: GameEvent) => !!e.fortnight && e.fortnight.anchorWeek === undefined;
import { cycleForDate, rotationWeek, weekIndex } from '../src/lib/time';
import { planEventAlarm } from '../src/lib/notificationPlan';

let fail = 0, n = 0;
const ok = (c: boolean, m: string) => { n++; if (!c) { fail++; console.error('FAIL', m); } };
const re = events.find((e) => e.id === 'realm-expedition')!;
ok(!!re, 'Realm Expedition exists');
ok(re.cycleWeek === 'Arms Race' && !re.rotationWeek && !re.window, 'follows the Arms Race cycle only, no 4-week restriction');
ok(re.days.join() === 'Sat' && re.startUtc === '10:00' && re.durationHours === 24, 'Saturday 10:00 UTC for 24 hours kept');

const mon0 = new Date(Date.UTC(2026, 10, 23, 12));
for (const [al, rot] of [[0, 0], [1, 0], [0, 3], [1, 2]]) {
  const a = { aceLordAnchorWeek: weekIndex(mon0) + al, rotationAnchorWeek: weekIndex(mon0) + rot };
  let arWeeks = 0;
  for (let w = 0; w < 4; w++) {
    const sat = new Date(mon0.getTime() + (w * 7 + 5) * 864e5 - 1 * 3600e3); // Sat 11:00 UTC
    const cycle = cycleForDate(sat, a.aceLordAnchorWeek);
    const on = eventsOn(events, sat, a).some((e) => e.id === 'realm-expedition');
    if (cycle === 'Arms Race') { arWeeks++; ok(on, `RE on Arms Race Saturday (rotation week ${rotationWeek(sat, a.rotationAnchorWeek)})`); }
    else ok(!on, 'no RE on Ace Lord Saturday');
    if (cycle === 'Arms Race') ok(eventsOn(events, new Date(sat.getTime() - 864e5), a).every((e) => e.id !== 'realm-expedition'), 'not on Friday');
  }
  ok(arWeeks === 2, 'two Arms Race weeks per 4-week rotation');
  const starts = upcomingEventStarts(re, mon0, a, 28);
  ok(starts.length === 2 && starts[1].getTime() - starts[0].getTime() === 14 * 864e5, `two starts 14 days apart in 4 weeks (${starts.map((s) => s.toISOString())})`);
  const alarms = planEventAlarm(re, { ...a, alarms: { 'realm-expedition': true }, alarmLeadMinutes: 10, allianceTimes: {} } as never, mon0);
  ok(alarms.length >= 2, 'reminders cover both Arms Race weeks');
}

// ---- Eight consecutive weeks: cycle alternates, RE every Arms Race week, genuine 4-week events once per rotation.
{
  const a = { aceLordAnchorWeek: weekIndex(mon0), rotationAnchorWeek: weekIndex(mon0) };
  const seen: string[] = [];
  for (let w = 0; w < 8; w++) {
    const sat = new Date(mon0.getTime() + (w * 7 + 5) * 864e5 - 3600e3);
    const ids = eventsOn(events, sat, a).map((e) => e.id);
    seen.push(`${cycleForDate(sat, a.aceLordAnchorWeek)}:${ids.includes('realm-expedition') ? 'RE' : '-'}:${ids.includes('conquest-of-lords') ? 'CoL' : '-'}`);
    const tundra = ids.includes('tundra-ruins');
    ok(tundra === (rotationWeek(sat, a.rotationAnchorWeek) === 2), `Tundra Ruins only in rotation week 2 (week ${w + 1})`);
  }
  ok(seen.join() === Array.from({ length: 4 }, () => 'Ace Lord:-:CoL,Arms Race:RE:-').join(), `8-week pattern ${seen.join()}`);
}

// ---- Fortnight rotation: unknown week stays unconfirmed; a known week alternates independently of the cycle.
{
  const fc = events.find((e) => e.id === 'fort-contest')!;
  ok(fc.cycleWeek === 'Arms Race' && !fc.fortnight && fc.days.join() === 'Sat', 'Fort Contest runs on Arms Race Saturdays (owner confirmed)');
  ok(!codexRequests.some((r) => r.id === 'schedule-fort-contest-week'), 'no request once its week is known');
  for (let w = 0; w < 8; w++) {
    const aa = { aceLordAnchorWeek: weekIndex(mon0), rotationAnchorWeek: weekIndex(mon0) };
    const sat = new Date(mon0.getTime() + (w * 7 + 5) * 864e5 - 3600e3);
    const ids = eventsOn(events, sat, aa).map((e) => e.id);
    ok(ids.includes('fort-contest') === ids.includes('realm-expedition'), `Fort Contest and Realm Expedition share a week (week ${w + 1})`);
  }
  // The fortnight rotation itself (for events on their own every-other-week cycle) still works.
  const fort = { ...fc, cycleWeek: 'Both' as const, fortnight: {} };
  ok(scheduleCertainty(fort, true) === 'unconfirmed', 'an unconfirmed fortnight shows as unconfirmed');
  const a = { aceLordAnchorWeek: weekIndex(mon0), rotationAnchorWeek: weekIndex(mon0) };
  for (const parity of [0, 1]) {
    const known = { ...fort, fortnight: { anchorWeek: weekIndex(mon0) + parity } };
    const on = Array.from({ length: 8 }, (_, w) => isEventOn(known, new Date(mon0.getTime() + (w * 7 + 5) * 864e5), a));
    ok(on.every((x, w) => x === ((w + parity) % 2 === 0)), `confirmed fortnight alternates (parity ${parity}): ${on}`);
    ok(on.filter(Boolean).length === 4, 'four Fort Contests in eight weeks');
    ok(scheduleCertainty(known, false) === 'confirmed', 'a confirmed fortnight does not depend on the cycle week');
    ok(!codexRequestsFor(known), 'no request once its week is known');
  }
  const parsed = validateEvent({ ...fort, fortnight: { anchorWeek: 2950 } });
  ok(parsed.fortnight?.anchorWeek === 2950, 'data pack can confirm the Fort Contest week');
  let threw = false; try { validateEvent({ ...fort, fortnight: { anchorWeek: 1.5 } }); } catch { threw = true; }
  ok(threw, 'data pack rejects a bad fortnight week');
}

// ---- Certainty: random stays unconfirmed; cycle events are expected until the week is confirmed.
{
  const random = events.find((e) => e.cycleWeek === 'Random')!;
  ok(scheduleCertainty(random, true) === 'unconfirmed', 'random events never become confirmed');
  ok(scheduleCertainty(re, false) === 'expected' && scheduleCertainty(re, true) === 'confirmed', 'RE expected until the cycle is confirmed');
  const daily = events.find((e) => e.cycleWeek === 'Both' && !e.rotationWeek && !e.fortnight && !e.window && e.days.length === 7)!;
  ok(scheduleCertainty(daily, false) === 'confirmed', `every-week events are confirmed (${daily.id})`);
}

// ---- Today's Focus: predictions are worded as expected when the cycle is not confirmed.
{
  const base = { now: new Date('2026-12-14T03:00:00Z'), rows: [], currencies: [], royal: null, steps: [], openCodes: 0, eventConfidence: () => 'verified' as const,
    themes: [{ label: 'Ace Lord · Day 1', theme: 'Hero Upgrade', eventId: 'ace-lord' }] };
  const unsure = buildFocus({ ...base, cycleConfirmed: false })[0]!;
  ok(unsure.title.startsWith('Expected — Ace Lord Day 1') && /Confirm your current event week in-game/.test(unsure.why) && unsure.confidence === 'estimate', `unconfirmed focus: ${unsure.title} / ${unsure.why}`);
  const sure = buildFocus({ ...base, cycleConfirmed: true })[0]!;
  ok(sure.title === 'Ace Lord · Day 1: Hero Upgrade' && sure.confidence === 'verified', 'confirmed focus keeps normal wording');
  ok(unsure.id === sure.id, 'confirming the week keeps the same focus id (done/dismiss state survives)');
}

console.log(fail ? `Schedule: ${fail}/${n} failed` : `Schedule: ${n} checks passed`);
if (fail) process.exit(1);
