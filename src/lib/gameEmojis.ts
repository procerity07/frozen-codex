/**
 * The game's own emojis, by the number its <sprite> code uses. Read in order from the in-game emoji menu (player
 * screenshots, 28 Dec 2026); a recording of <sprite anim=74,75,5> and <sprite anim=4,5,5> in chat confirms the numbering.
 * The rose is in the game's list twice (4 and 81).
 */
export const GAME_EMOJIS = [
  '💦', '💥', '💔', '🍻', '🌹', '❤️', '😀', '😭', '😌', '😵', '😋', '😂', '😄', '😫', '😁', '😃', '😰', '😢', '😳', '😤', '🌚',
  '😣', '😮', '😡', '😠', '😟', '😞', '😝', '😈', '😚', '😘', '😗', '😖', '😕', '😔', '😇', '😴', '😓', '😒', '😑', '🔥', '😏',
  '😎', '😍', '💋', '✨', '🎂', '❓', '🐷', '😊', '😃', '☺️', '😉', '😜', '😨', '😱', '😪', '😷', '💤', '🎵', '💩', '👍', '👎',
  '👌', '👊', '✊', '✌️', '👋', '✋', '👐', '👇', '👆', '👉', '👈', '🙌', '🙏', '☝️', '👏', '💪', '💑', '💏', '🌹', '👀',
];
export const LAST_EMOJI = GAME_EMOJIS.length - 1;
/** Fastest speed offered, in pictures per second. */
export const MAX_SPEED = 20;

export type Sprite = { from: number; to: number; fps: number };

/** `<sprite=5>` for one emoji, `<sprite anim=74,75,5>` for an animation. */
export const spriteTag = ({ from, to, fps }: Sprite) => (from === to ? `<sprite=${from}>` : `<sprite anim=${from},${to},${fps}>`);

/** Reads a sprite code, or null if it isn't one the game's emoji list can show. */
export function readSprite(tag: string): Sprite | null {
  const t = tag.toLowerCase().replace(/["']/g, '').replace(/\s*([=,>])\s*/g, '$1');
  const one = /^<sprite(?: index)?=(\d{1,3})>$/.exec(t);
  const anim = /^<sprite anim=(\d{1,3}),(\d{1,3}),(\d{1,3})>$/.exec(t);
  const s = one ? { from: Number(one[1]), to: Number(one[1]), fps: 0 } : anim ? { from: Number(anim[1]), to: Number(anim[2]), fps: Number(anim[3]) } : null;
  return s && s.from <= s.to && s.to <= LAST_EMOJI && (s.from === s.to || (s.fps >= 1 && s.fps <= 60)) ? s : null;
}

/** Ready-made animations. Only neighbours in the game's list can be paired. */
export const ANIMATIONS: [string, Sprite][] = [
  ['Cheer', { from: 74, to: 75, fps: 5 }],
  ['Love', { from: 4, to: 5, fps: 5 }],
  ['Laugh', { from: 11, to: 12, fps: 5 }],
  ['Rage', { from: 23, to: 24, fps: 5 }],
  ['Kisses', { from: 29, to: 31, fps: 4 }],
  ['Vote', { from: 61, to: 62, fps: 3 }],
  ['Wave', { from: 67, to: 68, fps: 4 }],
  ['Punch', { from: 64, to: 65, fps: 4 }],
  ['Point', { from: 72, to: 73, fps: 4 }],
  ['Scream', { from: 54, to: 55, fps: 4 }],
  ['Clap', { from: 77, to: 78, fps: 3 }],
  ['Birthday', { from: 45, to: 46, fps: 3 }],
  ['Every emoji', { from: 0, to: LAST_EMOJI, fps: 10 }],
];
