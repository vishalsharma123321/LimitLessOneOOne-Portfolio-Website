import { useCallback, useEffect, useRef, useState } from "react";
import { sections } from "../content/studio";
import {
  activeIndexAt,
  computeChunkWindow,
  isInChunkWindow,
  type ScrollDirection,
  type SectionBounds,
} from "./chunkWindow";

const sectionIndexById = new Map<string, number>(
  sections.map(([id], i) => [id, i]),
);

function initialActiveIndex(): number {
  if (typeof window === "undefined") return 0;
  const hash = window.location.hash.slice(1);
  return sectionIndexById.get(hash) ?? 0;
}

export interface ChunkState {
  active: number;
  docked: boolean;
  direction: ScrollDirection;
  window: [number, number];
  /** Preload window for heavy media: strictly current + next in travel direction. */
  videoWindow: [number, number];
  isMounted: (index: number) => boolean;
  isVideoActive: (index: number) => boolean;
  prioritize: (id: string) => void;
}

/**
 * Sliding-window section loader backed by cached section bounds so scrolling
 * never forces synchronous layout reads.
 *
 * - On initial load at the hero (index 0): loads ONLY [0, 1] (hero + Web).
 * - While scrolling: keeps the immediate boundary section mounted for zero-flash
 *   transitions, preloads the next section ahead, and releases far-off sections
 *   so hardware video decoders and canvases stay bounded.
 */
export function useSectionChunks(enabled: boolean, wide: boolean): ChunkState {
  const total = sections.length;
  const [state, setState] = useState<{
    active: number;
    docked: boolean;
    direction: ScrollDirection;
    window: [number, number];
    videoWindow: [number, number];
  }>(() => {
    const start = initialActiveIndex();
    return {
      active: start,
      docked: start > 0,
      direction: 1,
      // Keep hero + 1 lookahead on initial load (exactly 2 sections out of 8).
      window: computeChunkWindow(start, total, 1, { ahead: 1, behind: start === 0 ? 0 : 1 }),
      videoWindow: computeChunkWindow(start, total, 1, { ahead: 1, behind: 0 }),
    };
  });

  const boundsRef = useRef<SectionBounds[]>([]);
  const headerHeightRef = useRef(0);
  const maxScrollRef = useRef(0);
  const lastScrollYRef = useRef(0);
  const directionRef = useRef<ScrollDirection>(1);
  const jumpTargetRef = useRef<{ index: number; until: number } | null>(null);
  const currentRef = useRef(state);
  currentRef.current = state;

  const commit = useCallback(
    (
      nextActive: number,
      direction: ScrollDirection,
      forceTight = false,
      docked = nextActive > 0,
    ) => {
      const nextWindow = computeChunkWindow(nextActive, total, direction, {
        ahead: 1,
        behind: forceTight ? 0 : 1,
      });
      const nextVideoWindow = computeChunkWindow(nextActive, total, direction, {
        ahead: 1,
        behind: 1,
      });
      const prev = currentRef.current;
      if (
        prev.active === nextActive &&
        prev.docked === docked &&
        prev.direction === direction &&
        prev.window[0] === nextWindow[0] &&
        prev.window[1] === nextWindow[1] &&
        prev.videoWindow[0] === nextVideoWindow[0] &&
        prev.videoWindow[1] === nextVideoWindow[1]
      ) {
        return;
      }
      setState({
        active: nextActive,
        docked,
        direction,
        window: nextWindow,
        videoWindow: nextVideoWindow,
      });
    },
    [total],
  );

  const prioritize = useCallback(
    (id: string) => {
      const index = sectionIndexById.get(id);
      if (index === undefined) return;
      const prev = currentRef.current.active;
      const dir: ScrollDirection = index >= prev ? 1 : -1;
      directionRef.current = dir;
      // Hold target window during smooth anchor scrolling so intermediate films aren't fetched.
      jumpTargetRef.current = { index, until: performance.now() + 1800 };
      commit(index, dir, false);
    },
    [commit],
  );

  useEffect(() => {
    const header = document.querySelector<HTMLElement>("header");
    const main = document.querySelector("main");

    function getTargets() {
      return sections
        .map(([id]) => document.getElementById(id))
        .filter((el): el is HTMLElement => el !== null);
    }

    // Resolve shared section URLs after React has mounted the wrapper nodes.
    const initialHash = window.location.hash.slice(1);
    if (initialHash) {
      const initialEl = document.getElementById(initialHash);
      initialEl?.scrollIntoView({ behavior: "instant" });
    }

    function measure() {
      const targets = getTargets();
      headerHeightRef.current = header?.offsetHeight ?? 0;
      const docHeight = document.documentElement.scrollHeight;
      maxScrollRef.current = Math.max(0, docHeight - window.innerHeight);
      const y = window.scrollY;
      boundsRef.current = targets.map((el) => {
        const rect = el.getBoundingClientRect();
        return { top: rect.top + y, bottom: rect.bottom + y };
      });
    }

    let raf = 0;
    function update() {
      raf = 0;
      const y = window.scrollY;
      const delta = y - lastScrollYRef.current;
      if (Math.abs(delta) > 1) {
        directionRef.current = delta > 0 ? 1 : -1;
        lastScrollYRef.current = y;
      }
      const maxScroll = maxScrollRef.current;
      if (header) {
        header.style.setProperty(
          "--progress",
          String(maxScroll > 0 ? Math.max(0, Math.min(1, y / maxScroll)) : 0),
        );
      }
      const nextActive = activeIndexAt(
        y,
        window.innerHeight,
        headerHeightRef.current,
        maxScroll,
        boundsRef.current,
      );
      const jump = jumpTargetRef.current;
      if (jump) {
        if (nextActive === jump.index || performance.now() >= jump.until) {
          jumpTargetRef.current = null;
        } else {
          return;
        }
      }
      const hero = boundsRef.current[0];
      const dockThreshold = hero
        ? Math.min(240, Math.max(120, (hero.bottom - hero.top) * 0.28))
        : 180;
      const nextDocked = nextActive > 0 || y >= dockThreshold;
      commit(
        nextActive,
        directionRef.current,
        // At initial landing on hero before any scroll, keep strictly [0, 1].
        nextActive === 0 && y < 4,
        nextDocked,
      );
    }

    function clearJump() {
      jumpTargetRef.current = null;
    }

    function onScroll() {
      if (!raf) raf = requestAnimationFrame(update);
    }

    function onResize() {
      measure();
      onScroll();
    }

    function onHashChange() {
      const id = window.location.hash.slice(1);
      if (id) prioritize(id);
    }

    measure();
    lastScrollYRef.current = window.scrollY;
    update();

    const resizeObserver = new ResizeObserver(() => {
      measure();
      onScroll();
    });
    if (main) resizeObserver.observe(main);

    const opts: AddEventListenerOptions = { passive: true };
    window.addEventListener("scroll", onScroll, opts);
    window.addEventListener("resize", onResize, opts);
    window.addEventListener("hashchange", onHashChange, opts);
    window.addEventListener("wheel", clearJump, opts);
    window.addEventListener("touchstart", clearJump, opts);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("wheel", clearJump);
      window.removeEventListener("touchstart", clearJump);
    };
  }, [enabled, wide, commit, prioritize]);

  const isMounted = useCallback(
    (index: number) => isInChunkWindow(index, state.window),
    [state.window],
  );
  const isVideoActive = useCallback(
    (index: number) => isInChunkWindow(index, state.videoWindow),
    [state.videoWindow],
  );

  return {
    active: state.active,
    docked: state.docked,
    direction: state.direction,
    window: state.window,
    videoWindow: state.videoWindow,
    isMounted,
    isVideoActive,
    prioritize,
  };
}
