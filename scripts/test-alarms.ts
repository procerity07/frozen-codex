/* Event alarms must ring only on days the schedule says the event runs. Run: npx tsx scripts/test-alarms.ts */
import { events } from '../src/data/seed';
import { isEventOn, upcomingEventStarts } from '../src/lib/schedule';

let fail = 0, checked = 0;
const now = new Date('2026-12-14T03:00:00Z');
const anchorSets = [{ aceLordAnchorWeek: 2900, rotationAnchorWeek: 2900 }, { aceLordAnchorWeek: 2901, rotationAnchorWeek: 2902 }];
const rotational = events.filter((e) => e.cycleWeek === 'Ace Lord' || e.cycleWeek === 'Realm Expedition' || e.rotationWeek || e.window);
for (const a of anchorSets) {
  for (const e of events) {
    const starts = upcomingEventStarts(e, now, a, 56);
    for (const s of starts) {
      checked++;
      const day = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()));
      if (!isEventOn(e, day, a)) { fail++; console.error('FAIL', e.id, 'alarm on a day it does not run:', s.toISOString()); }
      if (s.getTime() <= now.getTime()) { fail++; console.error('FAIL', e.id, 'alarm in the past'); }
    }
    // Every running day with a start time gets an alarm (festival windows: first day / listed days only).
    if (!e.window && /^\d{1,2}:\d{2}$/.test(e.startUtc)) {
      for (let i = 1; i <= 56; i++) {
        const d = new Date(Date.UTC(2026, 11, 14) + i * 86_400_000);
        if (isEventOn(e, d, a) && !starts.some((s) => s.toISOString().slice(0, 10) === d.toISOString().slice(0, 10))) { fail++; console.error('FAIL', e.id, 'missing alarm on', d.toISOString().slice(0, 10)); }
      }
    }
  }
}
// A rotational event must skip some weeks its weekday comes round.
const fortnightly = rotational.filter((e) => !e.window && e.days.length);
for (const e of fortnightly) {
  const n = upcomingEventStarts(e, now, anchorSets[0]!, 56).length;
  if (n >= e.days.length * 8) { fail++; console.error('FAIL', e.id, 'rings every week'); }
}
if (fail) { console.error(`${fail} alarm check(s) failed`); process.exit(1); }
console.log(`Alarm schedule passed: ${checked} alarm dates over ${events.length} events (${fortnightly.length} rotational)`);
