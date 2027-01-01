/** Checks "Ask the Codex": each question must reach the right kind of answer, with working links and no guesses. */
import { readFileSync } from 'node:fs';
import { events, giftCodes, heroes } from '../src/data/seed';
import { STARTERS, ask, type HelperTopic } from '../src/lib/helper';
import { catalogue } from '../src/lib/library';
import { weekIndex } from '../src/lib/time';

let n = 0; const fails: string[] = [];
const ok = (c: boolean, what: string) => { n++; if (!c) fails.push(what); };
const now = new Date('2026-12-30T18:00:00Z'); // Wednesday of an Arms Race week
// Read as text: the catalogue itself imports icons, which don't load in Node.
const tools = [...readFileSync('src/lib/toolCatalog.ts', 'utf8').matchAll(/\{ label: (?:'([^']*)'|"([^"]*)"), sub: '([^']*)'.*?href: '([^']*)'.*?(?:keys: '([^']*)')?[^']*\}/g)]
  .map((m) => ({ label: (m[1] ?? m[2])!, sub: m[3]!, href: m[4]!, keys: m[5] }));
const codes = [...giftCodes, { code: 'TESTNEW', rewards: 'x', addedOn: '2026-12-29', status: 'active' as const }, { code: 'TESTOLD', rewards: 'x', addedOn: '2026-12-29', status: 'expired' as const }, { code: 'TESTMINE', rewards: 'x', addedOn: '2026-12-29', status: 'active' as const }];
const go = (q: string, topic?: HelperTopic) => ask(q, { now, events, codes, claimedCodes: ['TESTMINE'], anchors: { aceLordAnchorWeek: weekIndex(now) - 1, rotationAnchorWeek: weekIndex(now) - 1 }, cycleConfirmed: true, tools, topic });
const all = (q: string, topic?: HelperTopic) => { const a = go(q, topic); return [a.title, ...a.lines, a.note ?? '', ...a.links.map((l) => l.label)].join(' | '); };

ok(tools.length > 25 && tools.some((t) => t.label === 'Ask the Codex'), `only ${tools.length} tools read`);

const expect: [string, RegExp][] = [
  ['Arms Race Day 3 points', /^Arms Race Day 3: Enhance Gear.*Gear Essence 100/], ['arms race d5', /^Arms Race Day 5/], ['ace lord friday', /^Ace Lord Day 5/], ['what scores today', /^Arms Race Day 3/],
  ['what scores tomorrow', /^Arms Race Day 4/], ["What's on today?", /^What's on today.*Arms Race Day 3/], ['whats on tmr', /^What's on tomorrow/], ['events this weekend', /^What's on Saturday/],
  ['when is col', /^When is Conquest of Lords.*Sat 9 Jan, 12:00 UTC/], ['when is conqest of lords', /^When is Conquest of Lords/], ['when is the next arms race', /ends in 4d.*Mon 11 Jan/], ['when is evernight frost crown', /It ended on/],
  ['conquest of lords rewards', /rewards/], ['scorching front rules', /^Scorching Front: how it works/], ['arms race points', /what scores each day/],
  ['Citadel 25 cost', /^Citadel level 25.*Food: 63\.76M.*Wall 24/], ['castle 20-25', /^Citadel 20 to 25/], ['citadel 25 to 20', /^Citadel 20 to 25/], ['how much to upgrade citadel', /^Which Citadel level/], ['citadel 99', /no costs for that/], ['wall 24', /^Wall level 24/], ['infantry camp 10 to 20', /^Infantry Camp 10 to 20/],
  ['gear 17 to 20', /^Gear \+17 to \+20.*84,000/], ['holystone 20 to 25', /estimates/], ['rune 4★ to 5★', /^Rune 4★ to 5★/], ['construction 1 level 5', /^Construction I level 5/], ['T11 camp level', /level 35 camp/],
  ['when should I use bond gifts', /^Bond Gifts: when they score/], ['save stamina?', /^Stamina: when they score/], ['Any gift codes?', /TESTNEW/], ['what beats cavalry', /Archer beats Cavalry/], ['fire vs ice', /Ice beats Fire/],
  ['who is Fiona', /^Fiona.*Fire hero/], ['fiona curio', /^Fiona's curio/], ['how do i get anastacia', /^Where to get Anastasia/], ['daily reset', /00:00 UTC/], ['At which level will Totem be unlocked in Weapon Forge?', /^Lv\. 16/],
  ['how do i migrate realm', /Realm Migration/], ['new player tips', /New Player/], ['vip levels', /VIP Privileges/], ['hive planner', /^Hive Planner/], ['what is my best march for dens?', /^Your best march for dens/], ['best team for monster den', /^Your best march for dens/], ['where do i scan my gear', /Scan equipment/], ['refund', /game's support/], ['hello', /^Ask me about the game/], ['who are you', /not an AI/],
];
for (const [q, re] of expect) { const a = all(q); ok(re.test(a), `"${q}" gave: ${a.slice(0, 160)}`); }
for (const q of STARTERS) ok(go(q).found, `starter "${q}" has no answer`);

ok(!/TESTOLD|TESTMINE/.test(all('gift codes')), 'expired or claimed codes are listed');
ok(/^Arms Race Day 4/.test(all('and day 4?', { eventId: 'arms-race' })), 'follow-up day');
ok(/rewards/.test(all('what are the rewards?', { eventId: 'conquest-of-lords' })), 'follow-up rewards');
ok(/^Fiona's curio/.test(all('her curio', { heroId: 'fiona' })), 'follow-up hero');

// Opinions are declined, and nonsense is never answered.
for (const q of ['tier list', 'best hero for infantry', 'is Saya worth it', 'who should i pick anastasia or freya', 'strongest archer lineup']) ok(/don't rank or pick/.test(all(q)), `"${q}" should be declined`);
for (const q of ['weather in london', 'write me a poem', 'asdfgh', 'how old is the president', '???', '', '   ', '12345', '((((', 'a'.repeat(5000)]) { const a = go(q); ok(!a.found, `"${q.slice(0, 30)}" was answered: ${a.title}`); }

// Every event and hero can be asked about by name, and every link leads to a real page.
const guides = catalogue().byId as unknown as { get?: (k: string) => unknown } & Record<string, unknown>;
const guideOk = (id: string) => !!(guides.get ? guides.get(id) : guides[id]);
const links = (q: string) => { for (const l of go(q).links) {
  const e = /^\/event\/(.+)$/.exec(l.href), h = /^\/hero\/(.+)$/.exec(l.href), g = /guide=([^&]+)/.exec(l.href);
  ok(e ? events.some((x) => x.id === e[1]) : h ? heroes.some((x) => x.id === h[1]) : g ? guideOk(decodeURIComponent(g[1]!)) : /^\/(tools|progression|events|heroes|cl|profile)\b/.test(l.href), `"${q}" links to ${l.href}`);
} };
for (const e of events) { const q = `when is ${e.name}`; ok(go(q).links.some((l) => l.href === `/event/${e.id}`), `"${q}" does not reach ${e.id}: ${go(q).title}`); links(q); }
for (const h of heroes) { const q = `${h.name} skills`; ok(go(q).links.some((l) => l.href === `/hero/${h.id}`), `"${q}" does not reach ${h.id}: ${go(q).title}`); }
for (const [q] of expect) { links(q); ok(!/undefined|NaN|\[object/.test(all(q)), `"${q}" has a broken value`); }

if (fails.length) { console.error(`helper: ${fails.length} of ${n} checks failed\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log(`helper: ${n} checks passed`);
