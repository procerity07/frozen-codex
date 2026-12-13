/* Event alarms must ring only on days the schedule says the event runs. Run: npx tsx scripts/test-alarms.ts */
import { events } from '../src/data/seed';
import { isEventOn, isRoyalArmsRaceDay, royalArmsRaceDays, ROYAL_ARMS_RACE_ID, todayThemes, upcomingEventStarts } from '../src/lib/schedule';
import { doubleDipPlan } from '../src/lib/planner';
import { dailyResetTimes, utcReminderTimes } from '../src/lib/reminders';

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
// Schedule helpers follow the event list they are given (live data), not the bundled copy.
{
  const check = (cond: boolean, msg: string) => { if (!cond) { fail++; console.error('FAIL', msg); } };
  check(royalArmsRaceDays(events).join() === 'Thu,Fri,Sat', 'bundled Royal Arms Race runs Thu–Sat');
  const updated = events.map((e) => (e.id === ROYAL_ARMS_RACE_ID ? { ...e, days: ['Wed' as const] } : e));
  check(royalArmsRaceDays(updated).join() === 'Wed', 'an updated event list changes the Royal Arms Race days');
  const wed = new Date('2026-12-09T12:00:00Z');
  check(isRoyalArmsRaceDay(wed, updated) && !isRoyalArmsRaceDay(wed, events), 'Royal Arms Race day check uses the given list');
  check(doubleDipPlan(updated).find((r) => r.weekday === 'Wed')!.royal.length > 0 && doubleDipPlan(events).find((r) => r.weekday === 'Wed')!.royal.length === 0, 'double-dip plan uses the given list');
  const tue = new Date('2026-12-08T12:00:00Z');
  const a = { aceLordAnchorWeek: 0, rotationAnchorWeek: 0 };
  const extra = { ...events.find((e) => e.category === 'Core Cycle' && e.id !== 'ace-lord' && e.id !== 'arms-race')!, id: 'test-mini', name: 'Test Mini', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const, cycleWeek: 'Both' as const, rotationWeek: undefined, window: undefined };
  check(todayThemes(tue, a, [...events, { ...extra, days: [...extra.days] }]).some((t) => t.eventId === 'test-mini') && !todayThemes(tue, a, events).some((t) => t.eventId === 'test-mini'), 'daily themes use the given list');
}
// Daily reset and game-time reminders are absolute UTC moments, so they never drift when clocks change.
{
  const check = (cond: boolean, msg: string) => { if (!cond) { fail++; console.error('FAIL', msg); } };
  const now = new Date('2026-03-27T12:00:00Z'); // the weekend Europe moves its clocks
  for (const lead of [10, 30, 60]) {
    const t = dailyResetTimes(now, lead, 14);
    check(t.length === 14, `14 daily reset alarms (lead ${lead})`);
    check(t.every((d) => (d.getUTCHours() * 60 + d.getUTCMinutes()) === 24 * 60 - lead), `every reset alarm is exactly ${lead} min before 00:00 UTC`);
    check(t[0]!.toISOString() === new Date(Date.UTC(2026, 2, 28) - lead * 60_000).toISOString(), `first reset alarm is tonight (lead ${lead})`);
  }
  const late = dailyResetTimes(new Date('2026-03-27T23:55:00Z'), 10, 14);
  check(late[0]!.toISOString() === '2026-03-28T23:50:00.000Z' && late.length === 14, 'a reset alarm already past today is skipped');
  const rem = { id: 'r', title: 'Shield', days: [0, 3], time: '18:00', zone: 'utc' as const, enabled: true };
  const rt = utcReminderTimes(rem, now, 14);
  check(rt.length === 4 && rt.every((d) => d.getUTCHours() === 18 && d.getUTCMinutes() === 0 && [1, 4].includes(d.getUTCDay())), 'UTC reminder fires Mon and Thu at 18:00 UTC only');
  check(utcReminderTimes({ ...rem, zone: 'local' }, now, 14).length === 0, 'local reminders are not dated UTC alarms');
  check(utcReminderTimes({ ...rem, days: [] }, now, 14).length === 15, 'a UTC reminder with no days set fires every day');
}
if (fail) { console.error(`${fail} alarm check(s) failed`); process.exit(1); }
console.log(`Alarm schedule passed: ${checked} alarm dates over ${events.length} events (${fortnightly.length} rotational)`);
