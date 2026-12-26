export const clamp = (value: number) => Math.max(0, Math.min(1, value));
export function progressAt(offset: number, travel: number) {
  return travel <= 0 ? 0 : clamp(offset / travel);
}
