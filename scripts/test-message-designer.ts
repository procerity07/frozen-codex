import assert from 'node:assert/strict';
import { absorbTags, gameLength, hasMassMention, edit, encode, fillFields, parseMessage, splitMessage } from '../src/lib/messageDesigner';
import { ANIMATIONS, GAME_EMOJIS, readSprite, spriteTag } from '../src/lib/gameEmojis';
import { validateBackup } from '../src/lib/backupSchema';
import { heroes } from '../src/data/seed';

const code = (text: ReturnType<typeof parseMessage>) => encode(text, 'Bulletin');
const original = '<style h3><color #00FF00>Shield</color ></style><br><b>{TIME}</b>';
const template = parseMessage(original);
const filled = fillFields(template, { '{TIME}': '18:00 UTC' });
assert.equal(code(filled), '<style h3><color=#00FF00>Shield</color></style><br><b>18:00 UTC</b>');
// Alliance mail rejects <br>: it gets normal line breaks, also inside styled text, and reads back the same.
assert.equal(encode(filled, 'Mail', true), '<style h3><color #00FF00>Shield</color></style>\n<b >18:00 UTC</b >');
assert.equal(encode(parseMessage('<b>a<br>b</b>'), 'Mail', true), '<b >a\nb</b >');
assert.deepEqual(parseMessage(encode(filled, 'Mail', true)), filled);
assert.equal(encode(filled, 'Chat', true), '<style h3><color #00FF00>Shield</color></style>\n<b >18:00 UTC</b >');
assert.equal(encode(filled, 'Discord'), '**Shield**\n**18:00 UTC**');
assert.equal(encode(filled, 'Plain'), filled.text);
assert.equal(encode(template, 'Bulletin', true), original.replace('</color >', '</color>').replace('<b>', '<b >').replace('</b>', '</b >'));
assert.equal(code(edit(parseMessage('<b>Hi</b>'), 'Hi!')), '<b>Hi!</b>');
for (const bad of ['<color=#000>bad</color>', '<script>', 'x</b>'])
  assert.throws(() => parseMessage(bad));
// Forgiving like the game: an open tag runs to the end; closing tags out of order still work.
assert.equal(code(parseMessage('<b>x')), '<b>x</b>');
assert.equal(code(parseMessage('<b><style h3>x</b></style>')), '<style h3><b>x</b></style>');
// Every tag in the community formatting guide reads and saves.
for (const ok of [
  '<color #FFFFFF>Please pay attention to</color><color #FF000B>THIS PLAYER!',
  '<style h2>⚔️ Alliance NAP ⚔️</style>',
  '<style h1>Big</style><style h3>small</style>',
  '<rotate=20>WE OFFER FREE COOKIES!!</rotate> Join us today!!',
  'Please pay attention to <u ><b >THIS',
  '<style h2><rotate=180><color #FFFFFF>:)</color></style></rotate> <b >Smiling face</b > in text, but <u >frowning face</u > when sent.',
  'H<sub>2</sub>O and x<sup>2</sup><br>next line',
  '<i >italic</i > and <I>caps</I>',
]) {
  const d = parseMessage(ok);
  assert.equal(parseMessage(encode(d, 'Mail', true)).text, d.text, ok);
}
const rich = parseMessage('<style h2><rotate=180><color #FFFFFF>:)</color></style></rotate> <u >x</u >');
assert.deepEqual(rich.ink[0], { heading: true, size: 'h2', rotate: 180, color: '#FFFFFF' });
assert.equal(encode(rich, 'Mail', true), '<style h2><rotate=180><color #FFFFFF>:)</color></rotate></style> <u >x</u >');
// Tags typed into the editor text are read as formatting on top of styling already applied.
const typed = absorbTags({ text: 'Hi <b >there</b >', ink: Array(17).fill({ color: '#2ECC71' }) });
assert.equal(typed.text, 'Hi there'); assert.deepEqual(typed.ink[3], { color: '#2ECC71', bold: true });
assert.throws(() => absorbTags({ text: 'a <blink>b', ink: [] }), /does not know the tag <blink>/);
// Russian letters count 2 for game limits.
assert.equal(gameLength('Привет'), 12);
assert.ok(splitMessage(parseMessage('Привет мир Привет мир'), 14, (x) => encode(x, 'Plain'), gameLength).every((p) => gameLength(p) <= 14));
const long = parseMessage('<b>Shield now 🛡️<br>Hold until midnight</b>');
const parts = splitMessage(long, 20, code);
assert.ok(parts.length > 1 && parts.every((s) => s.length <= 20));
assert.equal(parts.map((s) => parseMessage(s).text).join(''), long.text);
assert.deepEqual(splitMessage(long, 4, code), []);
const mailDesigns = [{ name: 'Reminder', code: code(template) }];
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
    splitMessage(d, 7 + unit.length * 2, code).map((x) => parseMessage(x).text),
    [unit + unit, unit + unit, unit],
  );
  assert.deepEqual(splitMessage(d, 6 + unit.length, code), []);
}
assert.equal(
  encode(parseMessage('<b><color=#ff0000>Red</color><color=#00ff00>Green</color></b>'), 'Discord'),
  '**RedGreen**',
);
const aa = parseMessage('<b>A</b>A');
assert.equal(code(edit(aa, 'A', { start: 0, end: 1 })), 'A');
assert.equal(code(edit(aa, 'A', { start: 1, end: 2 })), '<b>A</b>');
assert.equal(code(edit(aa, 'A', { start: 1, end: 1 })), 'A');
assert.equal(code(edit(aa, 'A', { start: 1, end: 1 }, true)), '<b>A</b>');
assert.ok(hasMassMention('@everyone!') && hasMassMention('Rally @here'));
assert.ok(!hasMassMention('Meet @hereafter'));
console.log('Boundary, grapheme, emphasis, selection and mention checks passed');

// Ordinary text with < in it is text, not an unknown tag.
for (const t of ['Rules:\n<3 to everyone', '< 100k troops: stay home', 'T10 <-> T11', 'power <5M']) {
  for (const d of ['Mail', 'Bulletin'] as const) assert.equal(encode(parseMessage(t), d).replace(/<br>/g, '\n'), t);
}
assert.throws(() => parseMessage('<blink>x</blink>'));
console.log('Text with < in it passed');

// Game emojis and animations.
assert.equal(GAME_EMOJIS.length, 83);
assert.deepEqual([4, 5, 20, 41, 62, 74, 75, 82].map((i) => GAME_EMOJIS[i]), ['🌹', '❤️', '🌚', '😏', '👎', '🙌', '🙏', '👀']);
const cheer = '<sprite anim=74,75,5>'.repeat(3) + '<sprite anim=4,5,5>';
for (const d of ['Chat', 'Bulletin'] as const) assert.equal(encode(parseMessage(cheer), d, true), cheer);
assert.equal(encode(parseMessage('<b>' + cheer + '</b>'), 'Mail', true), '<b >🙌🙌🙌🌹</b >');
assert.equal(encode(parseMessage(cheer), 'Discord'), '🙌🙌🙌🌹');
assert.equal(encode(parseMessage('<b>Hi <sprite=5></b>'), 'Plain'), 'Hi ❤️');
assert.equal(code(parseMessage('<SPRITE anim = "1, 2, 3">')), '<sprite anim=1,2,3>');
assert.equal(encode(parseMessage('<color #FFC0CB><sprite=5></color>'), 'Chat', true), '<color #FFC0CB><sprite=5></color>');
for (const bad of ['<sprite=83>', '<sprite anim=5,4,5>', '<sprite anim=1,2,0>', '<sprite>', '<sprite name=x>']) assert.throws(() => parseMessage(bad), /emoji numbers go from 0 to 82/);
for (const [, s] of ANIMATIONS) assert.deepEqual(readSprite(spriteTag(s)), s);
// Splitting never cuts an emoji code in half.
for (const n of [21, 30, 45]) {
  const out = splitMessage(parseMessage('Go ' + cheer + ' now'), n, (x) => encode(x, 'Chat', true));
  assert.ok(out.length > 1 && out.every((p) => p.length <= n && !/<sprite[^>]*$/.test(p)), `limit ${n}`);
  assert.equal(out.join('').match(/<sprite anim=\d+,\d+,\d+>/g)?.length, 4);
}
// Invisible text keeps the form players use, whichever tag form is picked.
for (const sp of [true, false]) assert.equal(encode(parseMessage('<color=#0000>x</color>'), 'Bulletin', sp), '<color #0000>x</color>');
console.log('Game emojis, animations and invisible text passed');
