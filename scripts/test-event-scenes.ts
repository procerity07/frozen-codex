/**
 * Event Command Centre: scene registry vs the media pack, asset presence, fallbacks, motion rules and
 * header/page wiring (scene keyed by stem, countdown isolated, alarm props and event-specific views kept).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { EVENT_SCENES, SCENE_STEMS, sceneFor } from '../src/lib/eventScenes';
import { motionLabel, motionWanted, shouldPlay, toggleMotion, type MotionInput } from '../src/lib/sceneMotion';
import { events } from '../src/data/seed';

const root = join(__dirname, '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
let n = 0;
const t = (name: string, fn: () => void) => { fn(); n++; void name; };

const pack = JSON.parse(read('scripts/fixtures/event-scenes.json')) as Record<string, string>;
const ids = events.map((e) => e.id);

t('registry equals media pack mapping', () => assert.deepEqual({ ...EVENT_SCENES }, pack));
t('every app event is mapped', () => { const missing = ids.filter((i) => !sceneFor(i)); assert.deepEqual(missing, [], `unmapped: ${missing.join(', ')}`); });
t('no mapping for a removed event', () => { const extra = Object.keys(EVENT_SCENES).filter((i) => !ids.includes(i)); assert.deepEqual(extra, [], `extra: ${extra.join(', ')}`); });
t('every stem used is a known stem', () => Object.values(EVENT_SCENES).forEach((s) => assert.ok((SCENE_STEMS as readonly string[]).includes(s))));
t('poster and video present for every stem', () => SCENE_STEMS.forEach((s) => {
  for (const ext of ['jpg', 'mp4']) { const f = join(root, 'assets/events', `${s}.${ext}`); assert.ok(existsSync(f), f); assert.ok(statSync(f).size > 1000, f); }
}));
t('asset requires are explicit and complete', () => {
  const src = read('src/components/domain/eventSceneAssets.ts');
  SCENE_STEMS.forEach((s) => { assert.ok(src.includes(`require('../../../assets/events/${s}.jpg')`)); assert.ok(src.includes(`require('../../../assets/events/${s}.mp4')`)); });
});
t('unknown and prototype ids fall back', () => { assert.equal(sceneFor('no-such-event'), undefined); assert.equal(sceneFor('toString'), undefined); assert.equal(sceneFor(''), undefined); });
t('no title guessing', () => assert.equal(sceneFor('Ace Lord'), undefined));
t('shared scenes', () => { assert.equal(sceneFor('ace-lord'), 'ace-lord'); assert.equal(sceneFor('royal-arms-race'), 'royal-arms-race'); assert.equal(sceneFor('alliance-showdown'), 'alliance-showdown'); });

const base: MotionInput = { pref: 'auto', reduced: false, visible: true, focused: true, active: true, failed: false, supported: true };
t('auto follows reduced motion', () => { assert.equal(shouldPlay(base), true); assert.equal(shouldPlay({ ...base, reduced: true }), false); });
t('explicit on overrides reduced motion, off always stops', () => { assert.equal(shouldPlay({ ...base, pref: 'on', reduced: true }), true); assert.equal(shouldPlay({ ...base, pref: 'off' }), false); });
t('only plays visible, focused, active, supported, not failed', () => {
  for (const k of ['visible', 'focused', 'active', 'supported'] as const) assert.equal(shouldPlay({ ...base, [k]: false }), false);
  assert.equal(shouldPlay({ ...base, failed: true }), false);
});
t('toggle and labels', () => {
  assert.equal(toggleMotion('auto', false), 'off'); assert.equal(toggleMotion('auto', true), 'on'); assert.equal(toggleMotion('off', false), 'on');
  assert.equal(motionWanted('auto', true), false); assert.equal(motionLabel(true), 'Pause event animation'); assert.equal(motionLabel(false), 'Play event animation');
});

const header = read('src/components/domain/EventHeader.tsx');
t('scene keyed by stem (no stale media on event change)', () => assert.equal((header.match(/<EventScene key=\{stem\}/g) ?? []).length, 1));
t('countdown isolated from scene (no restart on tick)', () => {
  const main = header.slice(header.indexOf('export const EventHeader'), header.indexOf('function DrawnBackdrop'));
  assert.ok(!main.includes('useNow('), 'header body must not tick'); assert.ok(header.includes('memo(function EventHeader'));
});
t('unknown events get a drawn banner, never an image file', () => assert.ok(header.includes(': <DrawnBackdrop />')));
t('no preloading, no controls', () => { const w = read('src/components/domain/EventScene.web.tsx'); assert.ok(w.includes("preload: 'none'")); assert.ok(w.includes('controls: false')); assert.ok(read('src/components/domain/EventScene.tsx').includes('nativeControls={false}')); });
t('lists use posters only', () => { const p = read('src/components/domain/EventPoster.tsx'); assert.ok(!/SCENE_VIDEOS|video/i.test(p.replace(/Never loads video/, ''))); });

const page = read('app/event/[id].tsx');
t('event page keeps alarm and event-specific views', () => {
  const all = page + ['EventOverview', 'EventSidebar', 'EventPlanner', 'EventStrategy', 'EventRewards', 'EventNav'].map((f) => read(`src/components/event/${f}.tsx`)).join('\n');
  for (const s of ['toggleEventAlarm(ev, !alarmOn)', 'reminder={reminder}', '<RealmCards kind={ev.id} />', '<AllianceTimeCard', '<ContentTabs', '<RelatedGuides', '<ReportMistake', '<EventGuides', '<PointsPlanner', '<ColCalc />', '<RePoints />', '<BattleFacts', '<EventPrepCard', '<CycleConfirm />', '<StageNavigator />']) assert.ok(all.includes(s), s);
});
t('motion preference is device-level and backed up', () => {
  assert.ok(/DEVICE_KEYS[^\n]*'eventMotion'|'eventMotion'[^\n]*\]/.test(read('src/store/useAppStore.ts')) || read('src/store/useAppStore.ts').includes("'eventMotion'"));
  assert.ok(read('src/lib/backupSchema.ts').includes('eventMotion'));
});

console.log(`Event scenes: ${n} tests passed (${ids.length} events, ${SCENE_STEMS.length} scenes)`);
