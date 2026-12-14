/**
 * Equipment screenshot recognition. Uses synthetic text-reader output (word boxes), not real screenshots:
 * it checks the decision logic (anchors, label fallback, confidence, wrong tab, errors), not the text reader.
 */
import assert from 'node:assert/strict';
import { SCAN_STEPS, SLOT_SPOTS, findAnchors, looksDuplicate, recognise, risky, slotRects, withCrops, type EquipKind, type Word } from '../src/lib/equipScan';

let n = 0; const t = (name: string, f: () => void) => { f(); n++; console.log(`ok ${name}`); };
const w = (text: string, x: number, y: number, s = 1): Word => ({ text, bbox: { x0: x, y0: y - 15 * s, x1: x + 50 * s, y1: y + 15 * s } });

/** A screen of the given size: optional title/tabs, and a "+N" label at each piece spot. */
function screen(kind: EquipKind, W: number, H: number, vals: (number | null)[], opt: { title?: boolean; tabs?: boolean } = {}) {
  const s = W / 900; const titleY = H * 0.06; const tabsY = H * 0.69;
  const words: Word[] = [];
  if (opt.title !== false) words.push(w('LORD', W * 0.17, titleY, s), w('INFO', W * 0.29, titleY, s));
  if (opt.tabs !== false) words.push(w('GEAR', W * 0.09, tabsY, s), w('RUNE', W * 0.3, tabsY, s), w('TOTEM', W * 0.5, tabsY, s), w('HOLYSTONE', W * 0.72, tabsY, s));
  const span = tabsY - titleY;
  SLOT_SPOTS[kind].forEach((p, i) => { const v = vals[i]; if (v !== null && v !== undefined) words.push(w(`+${v}`, p.x * W + 4 * s, titleY + p.t * span, s)); });
  return words;
}

const steps = (k: EquipKind) => SCAN_STEPS.filter((s) => s.kind === k);

t('all five Totem sets read with high confidence on a standard screen', () => {
  assert.equal(steps('totem').length, 5);
  for (const [i] of steps('totem').entries()) {
    const r = recognise('totem', screen('totem', 900, 2000, [i + 1, i + 2, i + 3]), 900, 2000);
    assert.equal(r.code, 'ok'); assert.equal(r.method, 'anchors'); assert.ok(r.confidence >= 0.75);
    assert.deepEqual(r.reads.map((x) => x.value), [i + 1, i + 2, i + 3]);
  }
});
t('all four Holystone sets read', () => {
  assert.equal(steps('holystone').length, 4);
  for (const [i] of steps('holystone').entries()) {
    const r = recognise('holystone', screen('holystone', 900, 2000, [i, 10, 20]), 900, 2000);
    assert.equal(r.code, 'ok'); assert.deepEqual(r.reads.map((x) => x.value), [i, 10, 20]);
  }
});
t('gear and runes still read (no regression)', () => {
  assert.deepEqual(recognise('gear', screen('gear', 900, 2000, [1, 2, 3, 4, 5, 6]), 900, 2000).reads.map((x) => x.value), [1, 2, 3, 4, 5, 6]);
  const ru = recognise('rune', screen('rune', 900, 2000, [7, 8, 9, 10]), 900, 2000);
  assert.equal(ru.code, 'ok'); assert.deepEqual(ru.reads.map((x) => x.value), [7, 8, 9, 10]);
});
t('the reported bug: Totem screen without a readable "LORD INFO" title is no longer rejected', () => {
  const words = screen('totem', 900, 2000, [12, 13, 14], { title: false });
  assert.equal(findAnchors(words, 2000), null); // the old check failed here
  const r = recognise('totem', words, 900, 2000);
  assert.equal(r.code, 'partial'); assert.equal(r.method, 'labels');
  assert.deepEqual(r.reads.map((x) => x.value), [12, 13, 14]);
  assert.ok(r.reads.every((x) => !x.sure), 'label-only reads always need review');
});
t('cropped screenshot (no title, no tab row) still reads, for every kind', () => {
  for (const k of ['gear', 'rune', 'totem', 'holystone'] as EquipKind[]) {
    const vals = SLOT_SPOTS[k].map((_, i) => i + 3);
    const r = recognise(k, screen(k, 900, 2000, vals, { title: false, tabs: false }), 900, 2000);
    assert.equal(r.code, 'partial', k); assert.deepEqual(r.reads.map((x) => x.value), vals, k);
  }
});
t('different resolutions and aspect ratios (iOS 1170×2532, Android 720×1600, tablet 1536×2048)', () => {
  for (const [W, H] of [[1170, 2532], [720, 1600], [1536, 2048]] as const) {
    const r = recognise('totem', screen('totem', W, H, [5, 6, 7]), W, H);
    assert.equal(r.code, 'ok', `${W}x${H}`); assert.deepEqual(r.reads.map((x) => x.value), [5, 6, 7]);
  }
});
t('a Gear screen picked for a Totem step is reported as the wrong tab', () => {
  const r = recognise('totem', screen('gear', 900, 2000, [1, 2, 3, 4, 5, 6], { title: false, tabs: false }), 900, 2000);
  assert.equal(r.code, 'wrong-category'); assert.match(r.message, /Gear tab/);
});
t('totem names on a Holystone step are reported as the wrong tab', () => {
  const words = [...screen('holystone', 900, 2000, [1, 2, 3]), w('Bear', 100, 900), w('Eagle', 400, 900), w('Wolf', 650, 900)];
  const r = recognise('holystone', words, 900, 2000);
  assert.equal(r.code, 'wrong-category'); assert.match(r.message, /Totem tab/);
});
t('unreadable image, unrelated screen and screen with no levels give different messages', () => {
  assert.equal(recognise('totem', [], 900, 2000).code, 'unreadable');
  const other = recognise('totem', [w('HERO', 100, 100), w('Recruit', 300, 900)], 900, 2000);
  assert.equal(other.code, 'unsupported-layout');
  const empty = recognise('totem', screen('totem', 900, 2000, [null, null, null]), 900, 2000);
  assert.equal(empty.code, 'no-levels');
  assert.notEqual(other.message, empty.message);
});
t('partial reads: two of three pieces found', () => {
  const r = recognise('totem', screen('totem', 900, 2000, [4, null, 6]), 900, 2000);
  assert.equal(r.code, 'partial'); assert.deepEqual(r.reads.map((x) => x.value), [4, null, 6]); assert.match(r.message, /2 of 3/);
});
t('ambiguous labels without anchors are not guessed into pieces', () => {
  const words = [w('+3', 100, 500), w('+4', 600, 900), w('+5', 300, 1300), w('+6', 800, 1500)];
  const r = recognise('totem', words, 900, 2000);
  assert.ok(r.code === 'unsupported-layout' || r.code === 'wrong-category');
  assert.ok(r.reads.every((x) => x.value === null), 'nothing invented');
});
t('stat lines such as "+16%" are not mistaken for levels', () => {
  const words = [...screen('totem', 900, 2000, [2, 3, 4], { title: false, tabs: false }), w('+16%', 100, 1500), w('+250', 500, 1500)];
  assert.deepEqual(recognise('totem', words, 900, 2000).reads.map((x) => x.value), [2, 3, 4]);
});
t('close-up reads: agreement makes anchor reads sure, disagreement or label-only stays "check"', () => {
  const r = recognise('totem', screen('totem', 900, 2000, [4, 5, 6]), 900, 2000);
  const c = withCrops(r, ['+4', '+8', null]);
  assert.deepEqual(c.map((x) => [x.value, x.sure]), [[4, true], [8, false], [6, false]]);
  const lab = recognise('totem', screen('totem', 900, 2000, [4, 5, 6], { title: false }), 900, 2000);
  assert.ok(withCrops(lab, ['+4', '+5', '+6']).every((x) => !x.sure));
  assert.equal(slotRects('totem', findAnchors(screen('totem', 900, 2000, [1, 1, 1]), 2000)!, 900).length, 3);
});
t('duplicate uploads and protection of saved levels', () => {
  assert.ok(looksDuplicate([3, 4, 5], [[1, 1, 1], [3, 4, 5]]));
  assert.ok(!looksDuplicate([3, null, null], [[3, null, null]]), 'one value is not enough to call it a duplicate');
  assert.deepEqual(risky([5, 6, 7, null], [false, true, false, false], [4, 1, 7, 9]), [0], 'only unchecked values that change a saved level');
});
t('diagnostics carry hints and scores, never the screenshot text', () => {
  const r = recognise('totem', [...screen('totem', 900, 2000, [1, 2, 3]), w('PlayerName123', 300, 300)], 900, 2000);
  const s = JSON.stringify(r.diag);
  assert.ok(!s.includes('PlayerName123') && s.includes('"confidence"') && r.diag.indicators.includes('anchors'));
});
console.log(`Equipment scan: ${n} tests passed`);
