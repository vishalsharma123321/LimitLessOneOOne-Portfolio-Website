import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { chapters, duration, offsetAt, timeAt } from "./timeline";

function media(query: string) {
  const rule = matchMedia(query);
  return {
    subscribe(listener: () => void) {
      rule.addEventListener("change", listener);
      return () => rule.removeEventListener("change", listener);
    },
    matches: () => rule.matches,
  };
}
const motion = media(
  "(min-height: 531px) and (prefers-reduced-motion: no-preference)",
);
const landscape = media(
  "(min-width: 761px) and (min-height: 470px) and (min-aspect-ratio: 6/5)",
);
function measure() {
  const header = document
    .querySelector("header")!
    .getBoundingClientRect().height;
  const bottom = document.documentElement.scrollHeight - innerHeight;
  return chapters.map(({ id }) => {
    const el = document.getElementById(id)!;
    const stage = el.querySelector<HTMLElement>(".film-stage");
    return {
      top: Math.max(
        0,
        Math.min(bottom, el.getBoundingClientRect().top + scrollY - header),
      ),
      travel: stage ? el.offsetHeight - stage.offsetHeight : 0,
    };
  });
}

export function useWalkthrough() {
  const enabled = useSyncExternalStore(motion.subscribe, motion.matches);
  const wide = useSyncExternalStore(landscape.subscribe, landscape.matches);
  const [running, setRunning] = useState(false);
  const clock = useRef({ time: 0, position: 0 });
  function toggle() {
    if (running) {
      setRunning(false);
      return;
    }
    const bounds = measure();
    const previous = clock.current;
    // Resume an interrupted hold, restart from the bottom of the page.
    const time =
      Math.abs(scrollY - previous.position) < 2 && previous.time < duration
        ? previous.time
        : scrollY >= bounds[bounds.length - 1].top - 2
          ? 0
          : timeAt(scrollY, bounds);
    clock.current = { time, position: scrollY };
    setRunning(true);
  }
  useEffect(() => {
    if (!running) return;
    if (!enabled) {
      setRunning(false);
      return;
    }
    let bounds = measure();
    const begin = performance.now() - clock.current.time * 1000;
    let frame = 0;
    function tick(now: number) {
      const time = Math.min(duration, (now - begin) / 1000);
      const y = offsetAt(time, bounds);
      window.scrollTo({ top: y, behavior: "instant" });
      document.documentElement.style.setProperty(
        "--tour-progress",
        String(time / duration),
      );
      clock.current = { time, position: y };
      if (time < duration) frame = requestAnimationFrame(tick);
      else setRunning(false);
    }
    function stop() {
      cancelAnimationFrame(frame);
      setRunning(false);
    }
    function interrupt(event: Event) {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-playback]")
      )
        return;
      stop();
    }
    const onResize = () => {
      bounds = measure();
    };
    const controller = new AbortController();
    const opts = { signal: controller.signal, passive: true };
    window.addEventListener("wheel", stop, opts);
    window.addEventListener("touchstart", interrupt, opts);
    window.addEventListener("pointerdown", interrupt, opts);
    window.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") stop();
        else if (!["Enter", " "].includes(event.key)) stop();
        else interrupt(event);
      },
      opts,
    );
    document.addEventListener("visibilitychange", stop, opts);
    window.addEventListener("resize", onResize, opts);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      controller.abort();
      document.documentElement.style.removeProperty("--tour-progress");
    };
  }, [running, enabled]);
  return { enabled, wide, running, toggle };
}
export type Playback = ReturnType<typeof useWalkthrough>;
