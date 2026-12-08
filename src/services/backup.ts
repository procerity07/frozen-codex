import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { defaultState, PROFILE_META, type PersistedState } from '@/store/useAppStore';
import { heroes } from '@/data/seed';
import { makeRosterFile, parseRosterFile, type RosterEntry } from '@/lib/roster';

const isWeb = Platform.OS === 'web';

/** Web: browsers can't use expo-file-system, so download through a Blob link. */
function downloadOnWeb(name: string, text: string): string {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return name;
}

async function readPicked(asset: { uri: string; file?: Blob }): Promise<string> {
  if (isWeb) return asset.file ? asset.file.text() : (await fetch(asset.uri)).text();
  return new File(asset.uri).text();
}

export interface BackupFile { app: 'frozen-codex'; schema: 1; exportedAt: string; profile: PersistedState }

export async function exportProfile(profile: PersistedState): Promise<string> {
  const payload: BackupFile = { app: 'frozen-codex', schema: 1, exportedAt: new Date().toISOString(), profile };
  const name = `frozen-codex-backup-${new Date().toISOString().slice(0, 10)}.json`;
  if (isWeb) return downloadOnWeb(name, JSON.stringify(payload, null, 2));
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(JSON.stringify(payload, null, 2));
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Export Frozen Codex backup' });
  }
  return file.uri;
}

/** Only keys known to the current profile schema are restored. */
export function sanitizeProfile(raw: unknown): Partial<PersistedState> {
  if (typeof raw !== 'object' || raw === null) throw new Error('Backup is not a JSON object');
  const obj = raw as Record<string, unknown>;
  const src = (obj.app === 'frozen-codex' && typeof obj.profile === 'object' && obj.profile ? obj.profile : obj) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(defaultState) as (keyof PersistedState)[]) {
    if ((PROFILE_META as readonly string[]).includes(k)) continue;
    if (k in src && typeof src[k] === typeof defaultState[k]) out[k] = src[k];
  }
  return out as Partial<PersistedState>;
}

export async function importProfile(): Promise<Partial<PersistedState> | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (res.canceled || !res.assets[0]) return null;
  const text = await readPicked(res.assets[0]);
  return sanitizeProfile(JSON.parse(text));
}

export async function exportRoster(roster: Record<string, RosterEntry>): Promise<void> {
  const name = `frozen-codex-roster-${new Date().toISOString().slice(0, 10)}.json`;
  if (isWeb) { downloadOnWeb(name, JSON.stringify(makeRosterFile(roster), null, 2)); return; }
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(JSON.stringify(makeRosterFile(roster), null, 2));
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Export My Heroes' });
  }
}

/** Picks a roster file (or full backup) and returns validated entries to merge. */
export async function importRoster(): Promise<{ entries: Record<string, RosterEntry>; skipped: string[] } | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (res.canceled || !res.assets[0]) return null;
  const text = await readPicked(res.assets[0]);
  return parseRosterFile(JSON.parse(text), heroes);
}
