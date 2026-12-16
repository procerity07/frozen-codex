/**
 * When an event scene may animate. Pure, so it is tested without a player.
 * The scene is decoration: nothing here affects countdowns, status or alarms.
 */
export type EventMotion = 'auto' | 'on' | 'off';

export interface MotionInput {
  pref: EventMotion;
  /** System / browser "reduce motion". */
  reduced: boolean;
  /** Header at least partly on screen. */
  visible: boolean;
  /** This screen is the focused route. */
  focused: boolean;
  /** App in the foreground / browser tab visible. */
  active: boolean;
  /** The video failed to load or play (e.g. autoplay blocked): keep the poster. */
  failed: boolean;
  /** The platform can play the video at all. */
  supported: boolean;
}

/** The player's chosen motion setting: 'on' and 'off' are explicit; 'auto' follows reduced motion. */
export const motionWanted = (pref: EventMotion, reduced: boolean) => (pref === 'auto' ? !reduced : pref === 'on');

export function shouldPlay(m: MotionInput): boolean {
  return m.supported && !m.failed && motionWanted(m.pref, m.reduced) && m.visible && m.focused && m.active;
}

/** Label for the pause/resume control (describes the action). */
export const motionLabel = (playing: boolean) => (playing ? 'Pause event animation' : 'Play event animation');
/** The value stored when the player presses the control. */
export const toggleMotion = (pref: EventMotion, reduced: boolean): EventMotion => (motionWanted(pref, reduced) ? 'off' : 'on');
