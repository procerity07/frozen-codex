import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { type PersistedState } from '@/store/useAppStore';
import { heroes } from '@/data/seed';
import { BACKUP_SCHEMA, validateBackup, type BackupResult } from '@/lib/backupSchema';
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

export interface BackupFile { app: 'frozen-codex'; schema: number; exportedAt: string; profile: PersistedState }

export async function exportProfile(profile: PersistedState): Promise<string> {
  const payload: BackupFile = { app: 'frozen-codex', schema: BACKUP_SCHEMA, exportedAt: new Date().toISOString(), profile };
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

/** Checks a parsed backup against the profile schema (types, ranges, nested fields) and upgrades older versions. */
export function sanitizeProfile(raw: unknown): Partial<PersistedState> {
  return validateBackup<PersistedState>(raw, heroes).data;
}

export async function importProfile(): Promise<BackupResult<PersistedState> | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (res.canceled || !res.assets[0]) return null;
  const text = await readPicked(res.assets[0]);
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { throw new Error('This file is not valid JSON'); }
  return validateBackup<PersistedState>(parsed, heroes);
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

const RECOVERY_KEY = 'frozen-codex-recovery';
export interface RecoveryCopy { profileId: string; profileName: string; savedAt: string; data: PersistedState }

/** Saves the profile as it is now, just before an import replaces it, so the import can be undone. */
export async function saveRecovery(profileId: string, profileName: string, data: PersistedState): Promise<void> {
  const copy: RecoveryCopy = { profileId, profileName, savedAt: new Date().toISOString(), data };
  await AsyncStorage.setItem(RECOVERY_KEY, JSON.stringify(copy));
}
/** The copy saved before the last import, checked like any backup; null when there is none. */
export async function loadRecovery(): Promise<(Omit<RecoveryCopy, 'data'> & { data: Partial<PersistedState> }) | null> {
  try {
    const raw = await AsyncStorage.getItem(RECOVERY_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as RecoveryCopy;
    return { ...c, data: validateBackup<PersistedState>({ app: 'frozen-codex', schema: BACKUP_SCHEMA, profile: c.data }, heroes).data };
  } catch { return null; }
}
export const clearRecovery = () => AsyncStorage.removeItem(RECOVERY_KEY);
