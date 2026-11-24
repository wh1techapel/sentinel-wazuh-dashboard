// Akses bertipe ke TIMELINE.json, satu-satunya sumber kebenaran timeline.
import raw from "../TIMELINE.json";

export type Scene = { id: string; title: string; start: number; end: number; durationInFrames: number };
export type Transition = { id: string; name: string; start: number; end: number; matchFrame?: number };
export type Narration = { id: string; scene: string; text: string; start: number; end: number };

export const TL = raw as unknown as {
  meta: { fps: number; width: number; height: number; durationInFrames: number; framesPerBeat: number };
  scenes: Scene[];
  transitions: Transition[];
  narration: Narration[];
  subtitles: { start: number; end: number; text: string }[];
};

export const FPS = TL.meta.fps;
export const TOTAL = TL.meta.durationInFrames;
export const scene = (id: string) => {
  const s = TL.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`adegan ${id} tidak ada di TIMELINE.json`);
  return s;
};
export const tr = (id: string) => {
  const t = TL.transitions.find((x) => x.id === id);
  if (!t) throw new Error(`transisi ${id} tidak ada di TIMELINE.json`);
  return t;
};
export const sceneAt = (frame: number) => TL.scenes.find((s) => frame >= s.start && frame < s.end) ?? TL.scenes[TL.scenes.length - 1];
export const narrationAt = (frame: number) => TL.narration.find((n) => frame >= n.start && frame < n.end);
