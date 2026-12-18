import assert from 'node:assert/strict';
import { hasMassMention, edit, encode, fillFields, parseMessage, splitMessage } from '../src/lib/messageDesigner';
import { validateBackup } from '../src/lib/backupSchema';
import { heroes } from '../src/data/seed';

const mail = (text: ReturnType<typeof parseMessage>) => encode(text, 'Mail');
const original = '<style h3><color #00FF00>Shield</color ></style><br><b>{TIME}</b>';
const template = parseMessage(original);
const filled = fillFields(template, { '{TIME}': '18:00 UTC' });
assert.equal(mail(filled), '<style h3><color=#00FF00>Shield</color></style><br><b>18:00 UTC</b>');
assert.equal(encode(filled, 'Chat'), 'Shield\n18:00 UTC');
assert.equal(encode(filled, 'Discord'), '**Shield**\n**18:00 UTC**');
assert.equal(encode(filled, 'Plain'), filled.text);
assert.equal(encode(template, 'Bulletin', true), original.replace('</color >', '</color>'));
assert.equal(mail(edit(parseMessage('<b>Hi</b>'), 'Hi!')), '<b>Hi!</b>');
for (const bad of ['<b>x', '<color=#000>bad</color>', '<script>', '<b><style h3>x</b></style>'])
  assert.throws(() => parseMessage(bad));
const long = parseMessage('<b>Shield now 🛡️<br>Hold until midnight</b>');
const parts = splitMessage(long, 20, mail);
assert.ok(parts.length > 1 && parts.every((s) => s.length <= 20));
assert.equal(parts.map((s) => parseMessage(s).text).join(''), long.text);
assert.deepEqual(splitMessage(long, 4, mail), []);
const mailDesigns = [{ name: 'Reminder', code: mail(template) }];
const profile = {
  mailDesigns,
  troopFocus: 'All',
  alarms: {},
  claimedCodes: [],
  onboarded: true,
  alarmLeadMinutes: 10,
  showPortraits: true,
  tourDone: true,
  bagInventory: {},
  savedCalcs: {},
  manifestUrl: '',
  hapticsOn: true,
};
const result = validateBackup<typeof profile>({ app: 'frozen-codex', schema: 1, profile }, heroes);
assert.deepEqual(result.data.mailDesigns, mailDesigns);
console.log('Message formatting, import, edits, splitting and backup passed.');
const plain = (d: ReturnType<typeof parseMessage>) => encode(d, 'Plain');
for (const n of [4, 20, 40, 80, 120]) {
  const a = 'A'.repeat(n),
    b = 'B'.repeat(n);
  assert.deepEqual(splitMessage(parseMessage(a + ' ' + b), n, plain), [a, b]);
  assert.deepEqual(splitMessage(parseMessage(a + 'Z'), n, plain), [a, 'Z']);
}
for (const unit of ['👩🏽‍🚀', '🇬🇧', 'é', '守', '👨‍👩‍👧‍👦', '🏳️‍🌈']) {
  const d = parseMessage('<b>' + unit.repeat(5) + '</b>');
  assert.deepEqual(
    splitMessage(d, 7 + unit.length * 2, mail).map((x) => parseMessage(x).text),
    [unit + unit, unit + unit, unit],
  );
  assert.deepEqual(splitMessage(d, 6 + unit.length, mail), []);
}
assert.equal(
  encode(parseMessage('<b><color=#ff0000>Red</color><color=#00ff00>Green</color></b>'), 'Discord'),
  '**RedGreen**',
);
const aa = parseMessage('<b>A</b>A');
assert.equal(mail(edit(aa, 'A', { start: 0, end: 1 })), 'A');
assert.equal(mail(edit(aa, 'A', { start: 1, end: 2 })), '<b>A</b>');
assert.equal(mail(edit(aa, 'A', { start: 1, end: 1 })), 'A');
assert.equal(mail(edit(aa, 'A', { start: 1, end: 1 }, true)), '<b>A</b>');
assert.ok(hasMassMention('@everyone!') && hasMassMention('Rally @here'));
assert.ok(!hasMassMention('Meet @hereafter'));
console.log('Boundary, grapheme, emphasis, selection and mention checks passed');
