/** "Send to phone": the link must open to exactly the message that was written, and never break on a bad link. */
import assert from 'node:assert/strict';
import { hasMail, makeMailLink, readMailLink, scanCode, type MailLink } from '../src/lib/mailLink';
import { encode, parseMessage } from '../src/lib/messageDesigner';

const SITE = 'https://frozen-codex.pages.dev';
const hashOf = (l: string) => l.slice(l.indexOf('#'));
const reminder = `<style h3><color #FF1493>ALLIANCE EVENT REMINDER</color></style>\r\n\r\n<color #FFD700>WEDNESDAY UTC</color>\r\n🛡️ Alliance Defense, 01:00 UTC\r\n  ✉️ Check Alliance Mail for the team roster.\r\n🎯 Hunt Focus, 13:15 UTC\r\n\r\n<b >Questions?</b > Ask in chat. Привет 你好 <sprite anim=74,75,5>`;
const base: MailLink = { code: encode(parseMessage(reminder), 'Bulletin'), dest: 'Mail', spaced: true, limit: 0, name: 'Event mail' };

const link = makeMailLink(base, SITE);
assert.ok(link.startsWith(`${SITE}/tools/alliance-mail#`));
assert.ok(!/[\s<>"']/.test(link), 'one unbroken piece, so Windows has no line breaks to change');
const back = readMailLink(hashOf(link))!;
assert.deepEqual({ ...back, draft: undefined }, { ...base, draft: undefined });
const mail = encode(back.draft, back.dest, back.spaced);
assert.equal(mail, encode(parseMessage(reminder), 'Mail', true));
assert.ok(!mail.includes('\r') && mail.includes('\n'));
for (const dest of ['Mail', 'Bulletin', 'Chat', 'Discord', 'Plain'] as const) for (const spaced of [true, false]) {
  const m = readMailLink(hashOf(makeMailLink({ ...base, dest, spaced, limit: 500, name: '' }, SITE)))!;
  assert.deepEqual([m.dest, m.spaced, m.limit, m.name], [dest, spaced, 500, '']);
}
// The longest message the designer allows still comes back whole, with no scan code.
let long = '', n = 7; while (long.length < 7990) { n = (n * 7919 + 13) % 1_000_003; long += n.toString(36) + ' '; }
const big = makeMailLink({ ...base, code: long.trim() }, SITE);
assert.equal(readMailLink(hashOf(big))!.draft.text, long.trim());
assert.equal(scanCode(big), null);
const qr = scanCode(link)!;
assert.ok(qr && qr.size <= 117 && qr.path.startsWith('M0 0h7v1h-7z'), 'a normal reminder gets a scan code');
// Bad links say nothing rather than half-opening.
const h = hashOf(link);
for (const bad of ['', '#', '#m1=', '#m1=!!!!', h.slice(0, -20), h.slice(0, 40), '#x' + h.slice(1), '#m1=' + 'A'.repeat(70_000)]) assert.equal(readMailLink(bad), null, bad.slice(0, 30));
for (const code of ['', '   ', '<script>x</script>', 'a'.repeat(8001), 'x'.repeat(5_000_000)]) assert.equal(readMailLink(hashOf(makeMailLink({ ...base, code }, SITE))), null);
assert.ok(hasMail(h) && !hasMail('#other'));
console.log(`mail link: all checks passed (example link ${link.length} characters, scan code ${qr.size} squares)`);
