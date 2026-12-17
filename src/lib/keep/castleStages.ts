/**
 * Castle art stages for The Royal Keep. The art stands for the player's progress in Frozen Codex; it is not the in-game
 * castle model. Thresholds cover the game's real Citadel range (1–CITADEL_MAX, 45 since Dec 2026): six 5-level stages
 * for 1–30, then one for 31+ (the Soul Forge Temple tier). Add a stage by adding a row here and its art in castleArt.ts.
 */
export type CastleStageId = 'settlement' | 'outpost' | 'fortress' | 'stronghold' | 'royal-city' | 'grand-capital' | 'ascendant-kingdom';
export interface CastleStage {
  id: CastleStageId; name: string; from: number; to: number;
  /** Where the keep sits in the wide art, in % of width/height (used for cover cropping and markers). */
  focus: { x: number; y: number };
}
export const CASTLE_STAGES: readonly CastleStage[] = [
  { id: 'settlement', name: 'The Settlement', from: 1, to: 5, focus: { x: 55, y: 45 } },
  { id: 'outpost', name: 'The Outpost', from: 6, to: 10, focus: { x: 55, y: 42 } },
  { id: 'fortress', name: 'The Fortress', from: 11, to: 15, focus: { x: 55, y: 40 } },
  { id: 'stronghold', name: 'The Stronghold', from: 16, to: 20, focus: { x: 55, y: 40 } },
  { id: 'royal-city', name: 'The Royal City', from: 21, to: 25, focus: { x: 55, y: 38 } },
  { id: 'grand-capital', name: 'The Grand Capital', from: 26, to: 30, focus: { x: 55, y: 36 } },
  { id: 'ascendant-kingdom', name: 'The Ascendant Kingdom', from: 31, to: 45, focus: { x: 55, y: 34 } },
];

/** Stage for a recorded Citadel level. Unknown (null) shows the first stage with `known: false` so the UI can say so. */
export function castleStage(level: number | null | undefined): CastleStage & { known: boolean } {
  if (level === null || level === undefined || !Number.isFinite(level) || level < 1) return { ...CASTLE_STAGES[0]!, known: false };
  const l = Math.floor(level);
  const s = CASTLE_STAGES.find((x) => l >= x.from && l <= x.to) ?? CASTLE_STAGES[CASTLE_STAGES.length - 1]!;
  return { ...s, known: true };
}

/** The next stage and the level that reaches it (null at the last stage). */
export function nextCastleStage(level: number | null | undefined): { stage: CastleStage; at: number } | null {
  const cur = castleStage(level);
  if (!cur.known) return null;
  const i = CASTLE_STAGES.findIndex((s) => s.id === cur.id);
  const n = CASTLE_STAGES[i + 1];
  return n ? { stage: n, at: n.from } : null;
}
