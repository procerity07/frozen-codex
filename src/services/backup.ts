import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { type PersistedState } from '@/store/useAppStore';
import { heroes } from '@/data/seed';
import { listHeroes } from '@/db/repo';

/** Heroes the app knows now, including ones added by a data update, so restoring never drops them. */
async function knownHeroes() {
  try { const list = await listHeroes(); return list.length ? list : heroes; } catch { return heroes; }
}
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

export async function importProfile(): Promise<BackupResult<PersistedState> | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (res.canceled || !res.assets[0]) return null;
  const text = await readPicked(res.assets[0]);
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { throw new Error('This file is not valid JSON'); }
  return validateBackup<PersistedState>(parsed, await knownHeroes());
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
  return parseRosterFile(JSON.parse(text), await knownHeroes());
}

const OLD_RECOVERY_KEY = 'frozen-codex-recovery';
export const recoveryKey = (profileId: string) => `frozen-codex-recovery:${profileId}`;
export interface RecoveryCopy { profileId: string; profileName: string; savedAt: string; data: PersistedState }

/** Moves the old single shared copy (from before 2.0) to its own profile's key, once. */
async function migrateOldRecovery(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(OLD_RECOVERY_KEY);
    if (!raw) return;
    const c = JSON.parse(raw) as RecoveryCopy;
    if (c && typeof c.profileId === 'string' && c.profileId && !(await AsyncStorage.getItem(recoveryKey(c.profileId)))) {
      await AsyncStorage.setItem(recoveryKey(c.profileId), raw);
    }
    await AsyncStorage.removeItem(OLD_RECOVERY_KEY);
  } catch { /* leave the old copy where it is */ }
}

/** Saves this profile as it is now, before an import or link replaces it. Each profile keeps its own copy. */
export async function saveRecovery(profileId: string, profileName: string, data: PersistedState): Promise<void> {
  await migrateOldRecovery();
  const copy: RecoveryCopy = { profileId, profileName, savedAt: new Date().toISOString(), data };
  await AsyncStorage.setItem(recoveryKey(profileId), JSON.stringify(copy));
}
/** This profile's saved copy, checked like any backup; null when there is none. */
export async function loadRecovery(profileId: string): Promise<(Omit<RecoveryCopy, 'data'> & { data: Partial<PersistedState> }) | null> {
  try {
    await migrateOldRecovery();
    const raw = await AsyncStorage.getItem(recoveryKey(profileId));
    if (!raw) return null;
    const c = JSON.parse(raw) as RecoveryCopy;
    if (c.profileId !== profileId) return null;
    return { ...c, data: validateBackup<PersistedState>({ app: 'frozen-codex', schema: BACKUP_SCHEMA, profile: c.data }, await knownHeroes()).data };
  } catch { return null; }
}
/** Copies whose profile was deleted on this device, so they can be brought back as a new profile. */
export async function orphanRecoveries(liveIds: string[]): Promise<{ profileId: string; profileName: string; savedAt: string }[]> {
  try {
    await migrateOldRecovery();
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('frozen-codex-recovery:'));
    const out: { profileId: string; profileName: string; savedAt: string }[] = [];
    for (const k of keys) {
      const id = k.slice('frozen-codex-recovery:'.length);
      if (liveIds.includes(id)) continue;
      try { const c = JSON.parse((await AsyncStorage.getItem(k)) ?? 'null') as RecoveryCopy | null; if (c) out.push({ profileId: id, profileName: c.profileName, savedAt: c.savedAt }); } catch { /* skip */ }
    }
    return out;
  } catch { return []; }
}
export const clearRecovery = (profileId: string) => AsyncStorage.removeItem(recoveryKey(profileId));
