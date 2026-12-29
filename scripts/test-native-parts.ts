/**
 * Over-the-air updates reach every app on the same runtimeVersion, including the first one built for it. A package
 * with built-in (native) code added since then is missing there, and importing it directly closes the app at launch.
 * So: load it through a wrapper that copes without it, or raise runtimeVersion (and the version line) for a new APK.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import Module from 'node:module';
import { join } from 'node:path';

const root = join(__dirname, '..');
const RUNTIME = '2.0';
/** Native packages in v2.0.0, the first app on this runtime. */
const FIRST = ['@react-native-async-storage/async-storage', 'expo', 'expo-clipboard', 'expo-constants', 'expo-document-picker', 'expo-file-system', 'expo-font', 'expo-haptics', 'expo-image', 'expo-linking', 'expo-notifications', 'expo-router', 'expo-sharing', 'expo-splash-screen', 'expo-sqlite', 'expo-status-bar', 'expo-system-ui', 'expo-updates', 'expo-web-browser', 'lucide-react-native', 'react-native', 'react-native-gesture-handler', 'react-native-reanimated', 'react-native-safe-area-context', 'react-native-screens', 'react-native-svg', 'react-native-web', 'react-native-webview', 'react-native-worklets'];
/** Added since, each with the only file allowed to load it. */
const GUARDED: Record<string, string> = { 'expo-video': 'src/lib/video.ts' };

const app = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')).expo;
assert.equal(app.runtimeVersion, RUNTIME, 'New runtimeVersion: update RUNTIME and FIRST here to match its first app.');
const deps = Object.keys(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).dependencies).filter((d) => /expo|react-native/.test(d) && !d.startsWith('@expo-google-fonts/'));
const added = deps.filter((d) => !FIRST.includes(d));
assert.deepEqual(added.filter((d) => !GUARDED[d]), [], 'New native package: installed apps on this runtime do not have it.');

const files = ['app', 'src'].flatMap((d) => (readdirSync(join(root, d), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => `${d}/${f}`));
for (const f of files) {
  const text = readFileSync(join(root, f), 'utf8');
  for (const [pkg, only] of Object.entries(GUARDED)) {
    if (f !== only && !/\.web\.tsx?$/.test(f)) assert.ok(!new RegExp(`(from|import|require\\()\\s*'${pkg}'`).test(text), `${f} loads ${pkg} directly; use ${only}`);
  }
}

// The wrapper: null without the native part (and expo-video is never touched), the real thing with it.
const load = (Module as unknown as { _load: (...a: unknown[]) => unknown });
const real = load._load;
let present = false, touched = 0;
load._load = (id: unknown, ...rest: unknown[]) => {
  if (id === 'react-native') return { Platform: { OS: 'android' } };
  if (id === 'expo') return { requireOptionalNativeModule: () => (present ? {} : null) };
  if (id === 'expo-video') { touched++; if (!present) throw new Error("Cannot find native module 'ExpoVideo'"); return { VideoView: 1 }; }
  return real(id, ...rest);
};
const path = join(root, 'src/lib/video.ts');
const wrapper = () => { delete require.cache[path]; return (require(path) as { video: unknown }).video; };
assert.equal(wrapper(), null); assert.equal(touched, 0);
present = true;
assert.deepEqual(wrapper(), { VideoView: 1 }); assert.equal(touched, 1);
load._load = real;
console.log(`Native parts: ${deps.length} packages checked against the first v${RUNTIME} app; ${added.join(', ') || 'none'} loaded safely`);
