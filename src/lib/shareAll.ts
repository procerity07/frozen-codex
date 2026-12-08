import { heroes as allHeroes } from '@/data/seed';
import { makeShareCode, readShareCode } from '@/lib/shareCode';
import { citadelIsSet } from '@/components/domain/MyAccount';
import { MAX_PROFILES, useAppStore, type CurioChoice } from '@/store/useAppStore';

/** One code holding everything the app knows about the account. */
export function makeAccountCode() {
  const st = useAppStore.getState();
  return makeShareCode({ roster: st.roster, curioChoice: st.curioChoice, citadel: st.citadel, myStats: st.myStats, realm: st.realm, troopFocus: st.troopFocus, speedups: st.speedups, soulficeChoice: st.soulficeChoice });
}

/** Loads a code. Adds or updates; anything the code doesn't hold is kept. Returns a short result line. */
export function loadAccountCode(code: string, asNewProfile = false) {
  const d = readShareCode(code, allHeroes);
  if (asNewProfile) {
    const lord = d.realm && typeof d.realm === 'object' ? String((d.realm as { lordName?: unknown }).lordName ?? '') : '';
    const app = useAppStore.getState();
    if (app.profiles.length >= MAX_PROFILES) throw new Error(`You already have ${MAX_PROFILES} profiles. Delete one first, or load into this profile.`);
    app.switchProfile(app.addProfile(lord));
  }
  const st = useAppStore.getState();
  st.mergeRoster(d.roster);
  if (d.curioChoice) useAppStore.setState({ curioChoice: { ...st.curioChoice, ...(d.curioChoice as Record<string, CurioChoice>) } });
  if (d.myStats) useAppStore.setState({ myStats: { ...st.myStats, ...d.myStats } });
  if (d.speedups) useAppStore.setState({ speedups: { ...st.speedups, ...d.speedups } });
  if (d.soulficeChoice) useAppStore.setState({ soulficeChoice: { ...st.soulficeChoice, ...(d.soulficeChoice as typeof st.soulficeChoice) } });
  if (d.citadel && typeof d.citadel === 'object') st.setCitadel(d.citadel as Partial<typeof st.citadel>);
  if (d.realm && typeof d.realm === 'object') st.setRealm(d.realm as Partial<typeof st.realm>);
  if (d.troopFocus) st.setTroopFocus(d.troopFocus as typeof st.troopFocus);
  return `${asNewProfile ? `New profile "${useAppStore.getState().profiles.find((p) => p.id === useAppStore.getState().activeProfile)?.name}" made. ` : ''}Loaded ${Object.keys(d.roster).length} heroes and your account details${d.skipped ? ` (${d.skipped} unknown heroes skipped)` : ''}.`;
}

/** Plain-text summary of the build, for sending to an alliance leader. */
export function buildSummary() {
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
