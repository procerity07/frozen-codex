import { listHeroes } from '@/db/repo';
import { saveRecovery } from '@/services/backup';
import { citadelFromCode, makeShareCode, mergeDeep, readShareCode } from '@/lib/shareCode';
import { citadelIsSet } from '@/components/domain/MyAccount';
import { MAX_PROFILES, selectPersisted, useAppStore } from '@/store/useAppStore';

/** One code holding everything the app knows about the account. */
export function makeAccountCode() {
  const st = useAppStore.getState();
  return makeShareCode({ roster: st.roster, curioChoice: st.curioChoice, citadel: st.citadel, myStats: st.myStats, realm: st.realm, troopFocus: st.troopFocus, speedups: st.speedups, soulficeChoice: st.soulficeChoice });
}

/** Loads a code. The whole code is checked first; nothing changes if any part is damaged. A recovery copy of the
 *  profile is saved before loading into it. Adds or updates; anything the code doesn't hold is kept. */
export async function loadAccountCode(code: string, asNewProfile = false) {
  // The profile the player chose when they pressed Load. Everything below goes to this profile only.
  const startedOn = useAppStore.getState().activeProfile;
  const d = readShareCode(code, await listHeroes());
  const moved = () => new Error('You switched profile while the code was loading, so nothing was changed. Open the profile you want and load the code again.');
  if (useAppStore.getState().activeProfile !== startedOn) throw moved();
  let target = startedOn;
  if (asNewProfile) {
    const app = useAppStore.getState();
    if (app.profiles.length >= MAX_PROFILES) throw new Error(`You already have ${MAX_PROFILES} profiles. Delete one first, or load into this profile.`);
    target = app.addProfile(d.realm?.lordName ?? '');
    app.switchProfile(target);
  } else {
    const st = useAppStore.getState();
    const name = st.profiles.find((p) => p.id === st.activeProfile)?.name ?? '';
    // No recovery copy means no undo, so nothing is loaded.
    try { await saveRecovery(st.activeProfile, name, selectPersisted(st)); }
    catch { throw new Error('Could not save a recovery copy of this profile first, so nothing was changed. Free some storage, or load the code into a new profile.'); }
  }
  // The recovery copy belongs to `target`; never apply the data to a different profile.
  if (useAppStore.getState().activeProfile !== target) throw moved();
  const st = useAppStore.getState();
  st.mergeRoster(d.roster);
  // Only the parts the code holds are changed; nested maps (equipment levels, stars, owned materials,
  // build boosts, building levels) are merged entry by entry, never replaced as a whole.
  if (d.curioChoice) useAppStore.setState({ curioChoice: mergeDeep(st.curioChoice, d.curioChoice) });
  if (d.myStats) useAppStore.setState({ myStats: mergeDeep(st.myStats, d.myStats) });
  if (d.speedups) useAppStore.setState({ speedups: mergeDeep(st.speedups, d.speedups) });
  if (d.soulficeChoice) useAppStore.setState({ soulficeChoice: mergeDeep(st.soulficeChoice, d.soulficeChoice) });
  if (d.citadel) useAppStore.setState({ citadel: mergeDeep(st.citadel, citadelFromCode(d.citadel)) });
  if (d.realm) useAppStore.setState({ realm: mergeDeep(st.realm, d.realm) });
  if (d.troopFocus) st.setTroopFocus(d.troopFocus);
  const now = useAppStore.getState();
  return `${asNewProfile ? `New profile "${now.profiles.find((p) => p.id === now.activeProfile)?.name}" made. ` : 'A recovery copy of this profile was saved first (Settings › Backup). '}Loaded ${Object.keys(d.roster).length} heroes and your account details${d.skipped ? ` (${d.skipped} unknown heroes skipped)` : ''}${d.warnings.length ? `; ${d.warnings.length} values were out of range and were adjusted` : ''}.`;
}

/** Plain-text summary of the build, for sending to an alliance leader. */
export async function buildSummary() {
  const allHeroes = await listHeroes();
  const st = useAppStore.getState();
  const c = st.citadel;
  const lines = ['My Frozen Codex build'];
  lines.push(`Troop type: ${st.troopFocus === 'All' ? 'not chosen' : st.troopFocus}`);
  if (citadelIsSet(c)) lines.push(`Citadel: Lv. ${c.from}`);
  const kinds: [string, string][] = [['gear', 'Gear'], ['rune', 'Runes'], ['totem', 'Totems'], ['holystone', 'Holystones']];
  for (const [k, label] of kinds) {
    const v = Object.entries(c.pieceLevels ?? {}).filter(([key]) => key.startsWith(`${k}.`)).map(([, n]) => n);
    if (v.length) lines.push(`${label}: ${v.length} pieces set, lowest +${Math.min(...v)}, highest +${Math.max(...v)}, average +${Math.round(v.reduce((a, b) => a + b, 0) / v.length)}`);
  }
  const owned = Object.entries(st.roster);
  if (owned.length) lines.push(`Heroes: ${owned.length} owned`);
  const top = owned.map(([id, r]) => ({ r, h: allHeroes.find((h) => h.id === id) })).filter((x) => x.h)
    .sort((a, b) => (b.r.stars ?? 0) - (a.r.stars ?? 0) || b.h!.rarity - a.h!.rarity).slice(0, 5);
  if (top.length) lines.push(`Top heroes: ${top.map((x) => `${x.h!.name} ${x.r.stars ?? 0}★`).join(', ')}`);
  return lines.join('\n');
}
