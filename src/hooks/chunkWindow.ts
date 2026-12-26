export type ScrollDirection = 1 | -1;

export interface ChunkWindowOptions {
  /** Number of sections to preload ahead in the scroll direction (default 1). */
  ahead?: number;
  /** Number of sections to keep mounted behind the current section (default 1). */
  behind?: number;
}

export interface SectionBounds {
  top: number;
  bottom: number;
}

/**
 * Compute the inclusive [start, end] range of section indices that should be
 * mounted and preloaded around `active`.
 *
 * At the top of the page (active = 0) with defaults { ahead: 1, behind: 1 },
 * only sections 0 and 1 are loaded (hero + one default pre-scrolled section).
 */
export function computeChunkWindow(
  active: number,
  total: number,
  direction: ScrollDirection = 1,
  options: ChunkWindowOptions = {},
): [number, number] {
  if (total <= 0) return [0, -1];
  const ahead = Math.max(0, options.ahead ?? 1);
  const behind = Math.max(0, options.behind ?? 1);
  const index = Math.max(0, Math.min(total - 1, Math.trunc(active)));

  const start =
    direction === 1
      ? Math.max(0, index - behind)
      : Math.max(0, index - ahead);
  const end =
    direction === 1
      ? Math.min(total - 1, index + ahead)
      : Math.min(total - 1, index + behind);

  return [start, end];
}

export function isInChunkWindow(
  index: number,
  range: readonly [number, number],
): boolean {
  return index >= range[0] && index <= range[1];
}

/**
 * Find the active section index from cached document-relative bounds without
 * touching layout on scroll.
 */
export function activeIndexAt(
  scrollY: number,
  viewportHeight: number,
  headerHeight: number,
  maxScroll: number,
  bounds: readonly SectionBounds[],
): number {
  if (bounds.length === 0) return 0;
  if (scrollY >= maxScroll - 2) return bounds.length - 1;
  const probe = scrollY + (viewportHeight + headerHeight) / 2;
  let current = 0;
  for (let i = 0; i < bounds.length; i++) {
    if (bounds[i].top < probe) current = i;
  }
  return current;
}
