// Sound on board, made in the browser (Web Audio), no files: the ship's two-tone PA chime, VHF
// squelch, a phone's ringback and the beeps of a dropped call, sea noise, and a faint beating tone
// under Track A scenes whose beat quickens as the runaway goes on. Off until the reader turns it on
// in the console; the AudioContext is created on that gesture. Chapter 4's dropped call cuts every
// sound for a moment. In the immersive mode the hum sits where the scene is: panned along the hull
// by frame (aft on the left), darker on the lower decks; and every line that drops cuts the sound.
import { beatFor } from "./audio-core";
import { cutoffForDeck, deckSpan, frameNumber, panForFrame } from "./guide-core";
import { COMMS_EVENT, SCENE_EVENT, SEAM_EVENT, SFX_EVENT, type SceneChange, type SfxName } from "./scene-events";
import { SETTINGS_EVENT, motionAllowed, readSwitch, readVolume, type SettingsChange } from "./settings-core";
import { TOAST_EVENT } from "./toast";

const store = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

let context: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = readSwitch(store, "sound");
let volume = readVolume(store);
let drone: { a: OscillatorNode; b: OscillatorNode; gain: GainNode; pan: StereoPannerNode | null; tone: BiquadFilterNode } | null = null;
const OPEN_CUTOFF = 20_000;

/** The immersive mode follows the console's motion switch and the system's reduced motion too. */
const immersive = () => readSwitch(store, "immersive") && motionAllowed(store, window.matchMedia("(prefers-reduced-motion: reduce)").matches);

const ensure = (): AudioContext | null => {
  if (!enabled) return null;
  if (!context) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
    master = context.createGain();
    master.gain.value = volume;
    master.connect(context.destination);
  }
  if (context.state === "suspended") void context.resume();
  return context;
};

const tone = (freq: number, start: number, length: number, level: number, type: OscillatorType = "sine") => {
  const ctx = ensure();
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const at = ctx.currentTime + start;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(master);
  osc.start(at);
  osc.stop(at + length + 0.05);
};

const noise = (start: number, length: number, level: number, low: number, high: number) => {
  const ctx = ensure();
  if (!ctx || !master) return;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const band = ctx.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = (low + high) / 2;
  band.Q.value = (low + high) / 2 / Math.max(1, high - low);
  const gain = ctx.createGain();
  const at = ctx.currentTime + start;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + length * 0.2);
  gain.gain.linearRampToValueAtTime(0, at + length);
  src.connect(band).connect(gain).connect(master);
  src.start(at);
};

export function playSfx(name: SfxName): void {
  if (!enabled) return;
  switch (name) {
    case "chime":
      tone(659.25, 0, 1.2, 0.18);
      tone(523.25, 0.45, 1.6, 0.18);
      break;
    case "squelch":
      noise(0, 0.14, 0.12, 1200, 3200);
      break;
    case "feedback":
      tone(1860, 0, 0.7, 0.03, "sine");
      tone(2610, 0.2, 0.6, 0.02, "sine");
      break;
    case "dial":
      tone(400, 0, 1.0, 0.06);
      tone(450, 0, 1.0, 0.06);
      break;
    case "call-drop":
      [0, 0.32, 0.64].forEach((at) => tone(480, at, 0.18, 0.08, "square"));
      break;
    case "hum":
      tone(220, 0, 3, 0.04);
      tone(223, 0, 3, 0.04);
      break;
    case "water":
      noise(0, 2.4, 0.08, 120, 600);
      break;
  }
}

const setDrone = (beat: number | null) => {
  const ctx = ensure();
  if (!ctx || !master) return;
  if (beat === null) {
    if (drone) {
      drone.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    }
    return;
  }
  if (!drone) {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const a = ctx.createOscillator();
    const b = ctx.createOscillator();
    a.frequency.value = 110;
    b.frequency.value = 110 + beat;
    a.connect(gain);
    b.connect(gain);
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = OPEN_CUTOFF;
    const pan = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
    if (pan) gain.connect(pan).connect(tone);
    else gain.connect(tone);
    tone.connect(master);
    a.start();
    b.start();
    drone = { a, b, gain, pan, tone };
  }
  drone.b.frequency.setTargetAtTime(110 + beat, ctx.currentTime, 0.8);
  drone.gain.gain.setTargetAtTime(0.025, ctx.currentTime, 0.8);
};

/** Silence everything for a moment: the line is gone. */
const cut = (seconds: number) => {
  if (!context || !master) return;
  const now = context.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setValueAtTime(master.gain.value, now);
  master.gain.linearRampToValueAtTime(0, now + 0.05);
  master.gain.setValueAtTime(0, now + seconds);
  master.gain.linearRampToValueAtTime(volume, now + seconds + 1.2);
};

let lastScene: SceneChange | null = null;

/** Places the hum by the scene's frame and deck, or back in the middle, open, outside the mode. */
const place = () => {
  if (!context || !drone) return;
  const on = immersive() && lastScene !== null;
  const pan = on ? panForFrame(frameNumber(lastScene?.frame)) : 0;
  const cutoff = on ? cutoffForDeck(deckSpan(lastScene?.deck)) : OPEN_CUTOFF;
  drone.pan?.pan.setTargetAtTime(pan, context.currentTime, 0.6);
  drone.tone.frequency.setTargetAtTime(cutoff, context.currentTime, 0.6);
};

const follow = (scene: SceneChange) => {
  setDrone(beatFor(scene.track, scene.runaway));
  place();
};

export function setupAudio(): void {
  window.addEventListener(SFX_EVENT, (event) => playSfx((event as CustomEvent<SfxName>).detail));
  window.addEventListener(TOAST_EVENT, () => playSfx("chime"));
  window.addEventListener(SCENE_EVENT, (event) => {
    lastScene = (event as CustomEvent<SceneChange>).detail;
    if (enabled) follow(lastScene);
  });
  window.addEventListener(COMMS_EVENT, () => {
    if (!enabled || !immersive()) return;
    playSfx("squelch");
    window.setTimeout(() => cut(1.6), 140);
  });
  window.addEventListener(SEAM_EVENT, (event) => {
    const detail = (event as CustomEvent<{ seam?: string }>).detail;
    if (!enabled) return;
    if (detail.seam === "call-drop") {
      playSfx("call-drop");
      window.setTimeout(() => cut(2.4), 900);
    } else playSfx("squelch");
  });
  window.addEventListener(SETTINGS_EVENT, (event) => {
    const change = (event as CustomEvent<SettingsChange>).detail;
    if (change.name === "sound") {
      enabled = change.value === true;
      if (enabled) {
        ensure();
        if (lastScene) follow(lastScene);
        playSfx("chime");
      } else if (context && drone) {
        drone.gain.gain.setTargetAtTime(0, context.currentTime, 0.2);
      }
    } else if (change.name === "volume") {
      volume = Number(change.value);
      if (context && master) master.gain.setTargetAtTime(volume, context.currentTime, 0.1);
    } else if (change.name === "immersive" || change.name === "motion") {
      place();
    }
  });
  // A browser may refuse to start sound before a gesture on this page: the first one starts it.
  const resume = () => {
    if (enabled) {
      ensure();
      if (lastScene) follow(lastScene);
    }
  };
  window.addEventListener("pointerdown", resume, { once: true });
  window.addEventListener("keydown", resume, { once: true });
}
