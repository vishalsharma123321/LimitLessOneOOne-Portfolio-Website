// Seconds from the approved 30fps cut. Each pair of adjacent chapters
// is separated by a 1.2s vertical slide.
export const chapters = [
  { id: "origin", start: 0, end: 5 },
  { id: "web", start: 6.2, end: 14.8 },
  { id: "mobile", start: 16, end: 24 },
  { id: "ai", start: 25.2, end: 34 },
  { id: "iot", start: 35.2, end: 43.6 },
  { id: "work", start: 44.8, end: 49 },
  { id: "about", start: 50.2, end: 54.3 },
  { id: "connect", start: 55.5, end: 60.8 },
] as const;
export const duration = chapters[chapters.length - 1].end;

export const cues = {
  web: [0, 1.23, 2.87, 5.14, 6.9, 8.56],
  mobile: [0, 1.97, 3.06, 4.7, 5.83, 7.96],
  ai: [0, 1.85, 3.1, 5.03, 6.31, 8.76],
  iot: [0, 1.63, 3.9, 5.11, 6.54, 8.36],
} as const;
export type SceneId = keyof typeof cues;
export const isScene = (id: string): id is SceneId => Object.hasOwn(cues, id);

// More wheel travel for the actual transitions, less for hold frames.
// The inverse lets the tour visit exactly the same positions as the reader.
const stops = [0, 0.065, 0.415, 0.55, 0.91, 1];
function interpolate(
  value: number,
  from: readonly number[],
  to: readonly number[],
) {
  if (value <= from[0]) return to[0];
  for (let i = 1; i < from.length; i++) {
    if (value <= from[i]) {
      const f = (value - from[i - 1]) / (from[i] - from[i - 1]);
      return to[i - 1] + (to[i] - to[i - 1]) * f;
    }
  }
  return to[to.length - 1];
}
export function frameTime(id: SceneId, distance: number) {
  return interpolate(distance, stops, cues[id]);
}
export function scrollFraction(id: SceneId, time: number) {
  return interpolate(time, cues[id], stops);
}
export function pose(id: SceneId, t: number) {
  const [, a, b, c, d] = cues[id];
  return t < (a + b) / 2 ? 0 : t < (c + d) / 2 ? 1 : 2;
}
// Do not leave the reader on a double-exposed transition after a wheel input.
export function settled(id: SceneId, t: number) {
  const [, a, b, c, d] = cues[id];
  if (t > a && t < b) return t < (a + b) / 2 ? a : b;
  if (t > c && t < d) return t < (c + d) / 2 ? c : d;
  return t;
}
export type Bounds = { top: number; travel: number };
export function offsetAt(seconds: number, bounds: Bounds[]) {
  for (let i = 0; i < chapters.length; i++) {
    const { id, start, end } = chapters[i];
    const { top, travel } = bounds[i];
    if (seconds <= end) {
      return (
        top + (isScene(id) ? travel * scrollFraction(id, seconds - start) : 0)
      );
    }
    const next = chapters[i + 1];
    if (next && seconds < next.start) {
      const phase = (seconds - end) / (next.start - end);
      const slide = (1 - Math.cos(Math.PI * phase)) / 2;
      return top + travel + (bounds[i + 1].top - top - travel) * slide;
    }
  }
  return bounds[bounds.length - 1].top;
}
export function timeAt(y: number, bounds: Bounds[]) {
  for (let i = 0; i < chapters.length; i++) {
    const { top, travel } = bounds[i];
    const { id, start, end } = chapters[i];
    if (y <= top + travel + 1) {
      return (
        start +
        (isScene(id) && travel > 0 ? frameTime(id, (y - top) / travel) : 0)
      );
    }
    if (bounds[i + 1] && y < bounds[i + 1].top - 1) {
      const phase = (y - top - travel) / (bounds[i + 1].top - top - travel);
      return (
        end +
        ((chapters[i + 1].start - end) * Math.acos(1 - 2 * phase)) / Math.PI
      );
    }
  }
  return duration;
}
