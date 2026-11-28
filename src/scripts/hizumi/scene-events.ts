// The reader announces the scene in view; the backdrop, the top bar, the audio and the reading guide
// follow it. One event, so none of them has to measure the page itself.

export const SCENE_EVENT = "hzm:scene-change";
/** A track seam came into view: { from, to, seam }. */
export const SEAM_EVENT = "hzm:seam";
/** An entry was finished for the first time: { id }. */
export const ENTRY_DONE_EVENT = "hzm:entry-done";
/** Immersive mode: a paragraph where a call or a signal drops reached the reading line. */
export const COMMS_EVENT = "hzm:comms-lost";
/** A scene asks for a sound; the audio module plays it when sound is on. */
export const SFX_EVENT = "hzm:sfx";
export type SfxName = "chime" | "squelch" | "feedback" | "dial" | "call-drop" | "hum" | "water";

export interface SceneChange {
  index: number;
  track: string;
  chapter?: number;
  extra: boolean;
  day?: number;
  time?: string;
  deck?: string;
  /** Frame label as the text writes it, e.g. "FR 40". */
  frame?: string;
  place?: string;
  /** Hours since the runaway began, or null while the device was still calibrated. */
  runaway: number | null;
  /** The previous scene's track, when it differed: a seam was just crossed. */
  switchedFrom?: string;
  /** "call-drop" on chapter 4's cut from the mainland to the ship. */
  seam?: string;
}
