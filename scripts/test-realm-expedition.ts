/* Realm Expedition runs every Arms Race week (every two weeks), never in Ace Lord week. Run: npx tsx scripts/test-realm-expedition.ts */
import { events } from '../src/data/seed';
import { eventsOn, upcomingEventStarts } from '../src/lib/schedule';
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
console.log(fail ? `Realm Expedition: ${fail}/${n} failed` : `Realm Expedition: ${n} checks passed`);
if (fail) process.exit(1);
