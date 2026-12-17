/** The Codex Collection: art mapping, resolver and fallback, layout maths, navigation, gestures, favourites and prefs. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { heroes } from '../src/data/seed';
import { ART_H, ART_W, DEFAULT_FOCUS, TRANSPARENCY, collectionLabel, fitArt, heroFocus, portraitSources, resolveArt, shuffleOrder, step, swipeIntent } from '../src/lib/heroArt';
import { DEFAULT_ART_PREFS } from '../src/lib/artPrefs';

const mem = new Map<string, string>();
(globalThis as { window?: unknown }).window ??= { localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear(), key: (i: number) => [...mem.keys()][i] ?? null, get length() { return mem.size; } } };

let n = 0;
const t = (name: string, f: () => void | Promise<void>) => { const r = f(); if (r) throw new Error('sync only'); n++; console.log(`ok ${name}`); };
const root = join(__dirname, '..');
const manifest = readFileSync(join(root, 'scripts/fixtures/hero-manifest.csv'), 'utf8').trim().split('\n').slice(1).map((l) => { const [id, name, status] = l.split(','); return { id: id!, name: name!, status: status! }; });
const assetsSrc = readFileSync(join(root, 'src/components/heroes/heroArtAssets.ts'), 'utf8');
const ids = new Set(heroes.map((h) => h.id));
const files = (dir: string) => readdirSync(join(root, dir)).filter((f) => f.endsWith('.webp')).map((f) => f.replace('.webp', '')).sort();

t('manifest: every row is a seed hero with the matching name, one row per hero, covers the whole seed', () => {
  assert.equal(new Set(manifest.map((m) => m.id)).size, manifest.length);
  for (const m of manifest) { const h = heroes.find((x) => x.id === m.id); assert.ok(h, `unknown ${m.id}`); assert.equal(h!.name, m.name); }
  assert.equal(manifest.length, heroes.length);
  assert.ok(ids.has('tooka') && ids.has('infernal-tooka') && ids.has('snowball-and-ivy'));
});
t('every seed id has exactly one full and one thumbnail file, and nothing extra', () => {
  const want = [...ids].sort();
  assert.deepEqual(files('assets/heroes/art'), want); assert.deepEqual(files('assets/heroes/thumb'), want);
});
t('asset tables require every file explicitly, ids matching file names', () => {
  for (const id of ids) {
    assert.ok(assetsSrc.includes(`'${id}': require('../../../assets/heroes/art/${id}.webp')`), id);
    assert.ok(assetsSrc.includes(`'${id}': require('../../../assets/heroes/thumb/${id}.webp')`), id);
  }
  assert.equal((assetsSrc.match(/require\(/g) ?? []).length, ids.size * 2);
});
t('no hero image comes from the network', () => {
  for (const f of ['src/components/domain/HeroPortrait.tsx', 'src/components/heroes/ArtViewer.tsx', 'src/components/heroes/CollectionParts.tsx']) {
    const src = readFileSync(join(root, f), 'utf8');
    assert.ok(!/uri:|https?:|portraits'|usePortraits|loadPortraits/.test(src), f);
  }
  assert.ok(!existsSync(join(root, 'src/services/portraits.ts')));
});
const T = { art: { a: 1 }, thumb: { a: 2 }, hires: {} as Record<string, number> };
t('resolver: enhanced art, thumbnails for strips, none for heroes without art (never another hero)', () => {
  assert.deepEqual(resolveArt(T, 'a', 'viewer'), { kind: 'enhanced', source: 1, width: ART_W, height: ART_H });
  assert.equal(resolveArt(T, 'a', 'thumb').source, 2);
  assert.equal(resolveArt(T, 'a', 'grid').source, 1);
  assert.equal(resolveArt(T, 'b', 'viewer').kind, 'none');
  assert.equal(resolveArt(T, 'b', 'viewer').source, undefined);
  assert.equal(resolveArt(T, 'constructor', 'viewer').kind, 'none');
});
t('resolver: future higher-resolution files are used by the viewer only', () => {
  const H = { ...T, hires: { a: 9 } };
  assert.equal(resolveArt(H, 'a', 'viewer').kind, 'hires');
  assert.equal(resolveArt(H, 'a', 'grid').source, 1);
  assert.equal(resolveArt(H, 'a', 'thumb').source, 2);
});
t('portrait fallback: preferred size, then the other size of the same hero, never another hero', () => {
  const X = { art: { a: 1, b: 3 }, thumb: { a: 2 }, hires: {} as Record<string, number> };
  assert.deepEqual(portraitSources(X, 'a', true), [2, 1]); assert.deepEqual(portraitSources(X, 'a', false), [1, 2]);
  assert.deepEqual(portraitSources(X, 'b', true), [3]); assert.deepEqual(portraitSources(X, 'future-hero', true), []);
  assert.deepEqual(portraitSources(X, '__proto__', true), []);
});
t('focal points: default 50/25, override for paired portrait, unknown ids default', () => {
  assert.deepEqual(heroFocus('ada'), DEFAULT_FOCUS); assert.deepEqual(heroFocus('snowball-and-ivy'), { x: 50, y: 10 }); assert.deepEqual(heroFocus('constructor'), DEFAULT_FOCUS);
});
t('fitArt keeps 5:7, never crops and caps upscaling', () => {
  const a = fitArt(1000, 1000); assert.ok(a.width <= 1000 && a.height <= 1000);
  assert.ok(Math.abs(a.width / a.height - 5 / 7) < 0.01);
  const big = fitArt(5000, 5000); assert.equal(big.width, ART_W * 2.5); assert.equal(big.height, ART_H * 2.5);
  const narrow = fitArt(300, 2000); assert.ok(narrow.width <= 300);
  assert.deepEqual(fitArt(0, 500), { width: 0, height: 0 });
  assert.equal(fitArt(5000, 5000, 1000, 1400, 1).width, 1000);
});
t('navigation wraps around and handles empty or single collections', () => {
  assert.equal(step(4, 1, 5), 0); assert.equal(step(0, -1, 5), 4); assert.equal(step(0, 1, 1), 0); assert.equal(step(0, 1, 0), -1);
});
t('shuffle is deterministic, complete and starts on the current hero', () => {
  const a = shuffleOrder(12, 3, 42), b = shuffleOrder(12, 3, 42);
  assert.deepEqual(a, b); assert.equal(a[0], 3); assert.deepEqual([...a].sort((x, y) => x - y), [...Array(12).keys()]);
  assert.deepEqual(shuffleOrder(0, 0, 1), []);
});
t('swipes: sideways navigates, down closes, small or diagonal drags do nothing, zoomed never navigates', () => {
  assert.equal(swipeIntent(-100, 5, 0, 0, false), 'next'); assert.equal(swipeIntent(100, 5, 0, 0, false), 'prev');
  assert.equal(swipeIntent(5, 150, 0, 0, false), 'close'); assert.equal(swipeIntent(5, -150, 0, 0, false), null);
  assert.equal(swipeIntent(30, 10, 0, 0, false), null); assert.equal(swipeIntent(80, 80, 0, 0, false), null);
  assert.equal(swipeIntent(-300, 0, -2000, 0, true), null); assert.equal(swipeIntent(0, 300, 0, 2000, true), null);
});
t('collection labels follow the filters and never contain a fixed count', () => {
  assert.equal(collectionLabel({ units: ['Cavalry'] }), 'Cavalry Heroes');
  assert.equal(collectionLabel({}), 'All Heroes');
  assert.equal(collectionLabel({ favourites: true }), 'Favourite Heroes');
  assert.equal(collectionLabel({ own: 'owned' }), 'Owned Heroes');
  assert.equal(collectionLabel({ units: ['Cavalry'], rarities: [6] }), 'Filtered Heroes');
  assert.equal(collectionLabel({ query: 'ali' }), 'Filtered Heroes');
});
t('viewer source: no hardcoded collection size, no download or share feature, exact transparency text', () => {
  const v = readFileSync(join(root, 'src/components/heroes/ArtViewer.tsx'), 'utf8');
  assert.ok(!/\b71\b/.test(v));
  assert.ok(!/download|Sharing|share\(|saveToLibrary|MediaLibrary/i.test(v));
  assert.ok(v.includes('TRANSPARENCY'));
  assert.equal(TRANSPARENCY, 'The Codex Collection features enhanced, AI-assisted illustrations inspired by in-game character references. These unofficial interpretations may differ from the original artwork in Puzzles & Chaos.');
});

(async () => {
  const { DEVICE_KEYS, PROFILE_KEYS, useAppStore } = await import('../src/store/useAppStore');
  const { validateBackup } = await import('../src/lib/backupSchema');
  t('favourites are per profile, toggle on and off, independent of ownership', () => {
    assert.ok((PROFILE_KEYS as readonly string[]).includes('favouriteHeroes'));
    const s = useAppStore.getState();
    assert.deepEqual(s.favouriteHeroes, []);
    s.toggleFavouriteHero('alice'); assert.deepEqual(useAppStore.getState().favouriteHeroes, ['alice']);
    assert.equal(useAppStore.getState().roster['alice'], undefined);
    useAppStore.getState().toggleFavouriteHero('alice'); assert.deepEqual(useAppStore.getState().favouriteHeroes, []);
  });
  t('artwork preferences stay on the device and merge with defaults', () => {
    assert.ok((DEVICE_KEYS as readonly string[]).includes('artPrefs'));
    assert.deepEqual(useAppStore.getState().artPrefs, DEFAULT_ART_PREFS);
    useAppStore.getState().setArtPrefs({ gallery: 'art', interval: 12 });
    assert.deepEqual(useAppStore.getState().artPrefs, { ...DEFAULT_ART_PREFS, gallery: 'art', interval: 12 });
  });
  t('backups carry favourites and drop unknown junk', () => {
    const profile = { troopFocus: 'All', castles: [{ id: 'main', name: 'Main', kind: 'main' }], claimedCodes: [], roster: {}, realm: { number: 1, ageWeeks: 3, server: '', lordName: '' }, favouriteHeroes: ['alice', 'bob', 42] };
    const r = validateBackup<{ favouriteHeroes: string[] }>({ app: 'frozen-codex', schema: 1, profile }, heroes).data;
    assert.deepEqual(r.favouriteHeroes, ['alice', 'bob']);
    const none = validateBackup<{ favouriteHeroes?: string[] }>({ app: 'frozen-codex', schema: 1, profile: { ...profile, favouriteHeroes: undefined } }, heroes).data;
    assert.equal(none.favouriteHeroes, undefined, 'older backups leave favourites untouched');
  });
  console.log(`\n${n} hero art tests passed`);
})().catch((e) => { console.error(e); process.exit(1); });
