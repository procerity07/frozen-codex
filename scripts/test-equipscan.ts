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
  const s = W / 900; const titleY = H * 0.06; const tabsY = titleY + 1.36 * W; // geometry measured on real screenshots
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
t('iPhone 1179×2556 layout (shorter title-to-tabs gap) places the boxes on the labels', () => {
  // Measured on a player's iPhone Totem I and Holystone II screenshots (positions only): title 236, tabs 1703.
  const W = 1179, H = 2556; const tabs = [w('GEAR', 70, 1703, 1.3), w('RUNE', 300, 1703, 1.3), w('TOTEM', 530, 1703, 1.3)];
  // Totem: title not read, only the Wolf "+16" seen by the whole-screen reader.
  const tot = recognise('totem', [...tabs, w('+16', 844, 1029, 1.3)], W, H);
  const totRects = slotRects('totem', { titleY: 236, tabsY: 1703 }, W);
  tot.rects.forEach((r, i) => assert.ok(r && Math.abs(r.y - totRects[i]!.y) < 0.02 * W, `totem box ${i}`));
  // Holystone: a stray "+3" made four labels in a row; it must not be called the Rune tab.
  const hs = recognise('holystone', [w('LORD', 200, 236, 1.3), ...tabs, w('+5', 223, 817, 1.3), w('+6', 510, 872, 1.3), w('+5', 796, 817, 1.3), w('+3', 973, 848, 1.3)], W, H);
  assert.equal(hs.method, 'anchors'); assert.deepEqual(hs.reads.map((x) => x.value), [5, 6, 5]);
});
t('the reported bug: no readable "LORD INFO" title no longer rejects the screenshot (tab row is enough)', () => {
  const words = screen('totem', 900, 2000, [12, 13, 14], { title: false });
  const r = recognise('totem', words, 900, 2000);
  assert.equal(r.code, 'partial'); assert.equal(r.method, 'anchors');
  assert.deepEqual(r.reads.map((x) => x.value), [12, 13, 14]);
});
t('tab names as the reader actually returned them on real screenshots are accepted', () => {
  // Holystone screenshot: only "HOLYSTONE" was read (old rule needed two exact tab names). Totem: "oLvstond]".
  for (const tab of ['HOLYSTONE', '|HOLYSTONE|', 'oLvstond]']) {
    const a = findAnchors([w(tab, 650, 1604)], 2340, 1080);
    assert.ok(a && a.derived && Math.abs(a.titleY - (1604 - 1.36 * 1080)) < 1, tab);
  }
  assert.equal(findAnchors([w('coMmBATSET', 45, 1450)], 2340, 1080), null, '"Combat Set" is not the tab row');
});
t('real-screenshot fixture: every box covers the label position measured on genuine screenshots', () => {
  // Left edge (share of width) and middle (t: 0 = title, 1 = tab row) of each gold "+N" label, measured from the
  // pixels of the player's 1080×2340 Rune set 1, Totem I and Holystone I screenshots (gear checked by eye on crops).
  // Numbers only; no image is stored.
  const real: Partial<Record<EquipKind, [number, number][]>> = {
    rune: [[0.1, 0.618], [0.322, 0.659], [0.544, 0.658], [0.767, 0.618]],
    totem: [[0.145, 0.536], [0.433, 0.547], [0.717, 0.536]],
    holystone: [[0.191, 0.413], [0.433, 0.455], [0.676, 0.419]],
  };
  const W = 1080; const a = { titleY: 135, tabsY: 135 + 1.36 * W };
  for (const k of Object.keys(real) as EquipKind[]) {
    slotRects(k, a, W).forEach((r, i) => {
      const [fx, ft] = real[k]![i]!; const x = fx * W; const y = a.titleY + ft * (a.tabsY - a.titleY);
      assert.ok(x >= r.x && x <= r.x + r.w * 0.5 && y >= r.y && y <= r.y + r.h, `${k} piece ${i + 1} label inside its box`);
    });
  }
});
t('cropped screenshot (no title, no tab row) still reads, for every kind', () => {
  for (const k of ['gear', 'rune', 'totem', 'holystone'] as EquipKind[]) {
    const vals = SLOT_SPOTS[k].map((_, i) => i + 3);
    const r = recognise(k, screen(k, 900, 2000, vals, { title: false, tabs: false }), 900, 2000);
    assert.equal(r.code, 'partial', k); assert.deepEqual(r.reads.map((x) => x.value), vals, k);
  }
});
t('different resolutions and aspect ratios (1080×2340 real, iOS 1170×2532, Android 720×1600)', () => {
  for (const [W, H] of [[1080, 2340], [1170, 2532], [720, 1600]] as const) {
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
  // A Lord Info screen with no readable levels: the frame is found, the close-ups read nothing → nothing is filled in
  // (the scanner then reports "no levels"); a screen with only stray text and no frame reports "no-levels" directly.
  const empty = recognise('totem', screen('totem', 900, 2000, [null, null, null]), 900, 2000);
  assert.ok(withCrops(empty, [null, 'junk', '']).every((x) => x.value === null));
  const frameless = recognise('totem', [w('Bear', 100, 900)], 900, 2000);
  assert.equal(frameless.code, 'no-levels');
  assert.notEqual(other.message, frameless.message);
});
t('partial reads: two of three pieces found', () => {
  const r = recognise('totem', screen('totem', 900, 2000, [4, null, 6]), 900, 2000);
  const reads = withCrops(r, ['+4', null, '+6']);
  assert.deepEqual(reads.map((x) => x.value), [4, null, 6]); assert.ok(!reads[1]!.sure, 'missing piece is not invented');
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
t('close-up reads: agreement makes values sure; disagreement, label-only and partial frames stay "check"', () => {
  const r = recognise('totem', screen('totem', 900, 2000, [4, 5, 6]), 900, 2000);
  const c = withCrops(r, ['+4', '+8', null]);
  assert.deepEqual(c.map((x) => [x.value, x.sure]), [[4, true], [8, false], [6, false]]);
  const only = recognise('totem', screen('totem', 900, 2000, [null, null, null]).filter((x) => !x.text.startsWith('+')), 900, 2000);
  assert.deepEqual(withCrops(only, ['+1', '#16', 'junk']).map((x) => [x.value, x.sure]), [[1, true], [16, false], [null, false]]);
  const derived = recognise('holystone', screen('holystone', 900, 2000, [null, null, null], { title: false }), 900, 2000);
  assert.deepEqual(withCrops(derived, ['+12', '+9', '+10'], [true, false, true]).map((x) => x.sure), [true, false, true], 'one anchor: only values both readers agree on are sure');
  const lab = recognise('totem', screen('totem', 900, 2000, [4, 5, 6], { title: false, tabs: false }), 900, 2000);
  assert.ok(withCrops(lab, ['+4', '+5', '+6'], [true, true, true]).every((x) => !x.sure));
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
