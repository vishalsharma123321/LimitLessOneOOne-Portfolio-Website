import { useEffect, useRef, useState } from "react";
import { frameTime, pose, settled, type SceneId } from "./timeline";
import { clamp, progressAt } from "../hooks/storyMath";

import type { Playback } from "./useWalkthrough";

export function useFilm(
  id: SceneId,
  { running, enabled, wide }: Playback,
  loadVideo: boolean,
) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [step, setStep] = useState(0);
  const [phase, setPhase] = useState("start");
  const lastStepRef = useRef(0);
  const lastPhaseRef = useRef("start");
  const lastOpenRef = useRef(-1);
  const lastNextRef = useRef(-1);

  const commitStep = (next: number) => {
    if (lastStepRef.current !== next) {
      lastStepRef.current = next;
      setStep(next);
    }
  };
  const commitPhase = (next: string) => {
    if (lastPhaseRef.current !== next) {
      lastPhaseRef.current = next;
      setPhase(next);
    }
  };

  // Release hardware video decoder buffers whenever a film leaves the calculated chunk window,
  // and re-run source selection cleanly when it re-enters.
  useEffect(() => {
    const clip = video.current;
    if (!clip) return;
    if (!loadVideo) {
      clip.pause();
      clip.classList.remove("decoded");
      clip.load();
    } else if (enabled && clip.readyState === 0) {
      clip.load();
    }
  }, [loadVideo, enabled]);

  useEffect(() => {
    if (!loadVideo || !enabled) return;
    const clip = video.current!;
    const scene = root.current!;
    const viewport = stage.current!;
    let frame = 0,
      timer = 0,
      last = 0,
      time = clip.currentTime,
      goal = 0,
      distance = 0;
    let isVisible = false;
    let allowPlay = true;
    // Cached layout geometry to avoid forced reflow / getComputedStyle on every scroll event.
    let sceneTop = 0;
    let sceneBottom = 0;
    let stageTop = 0;
    let travel = 0;
    const control = scene.querySelector<HTMLInputElement>("[type=range]");

    function measureBounds() {
      const rect = scene.getBoundingClientRect();
      sceneTop = rect.top + scrollY;
      sceneBottom = rect.bottom + scrollY;
      stageTop = parseFloat(getComputedStyle(viewport).top) || 0;
      travel = Math.max(0, scene.offsetHeight - viewport.offsetHeight);
    }

    // Keep only the most recent target when the decoder is already seeking.
    function seek() {
      if (
        !clip.seeking &&
        clip.readyState >= 1 &&
        Number.isFinite(clip.duration) &&
        Math.abs(clip.currentTime - time) > (clip.paused ? 0.016 : 0.18)
      ) {
        clip.currentTime = Math.min(time, clip.duration - 0.035);
      }
    }

    function update(ms: number) {
      frame = 0;
      const dt = last ? Math.min(100, ms - last) : 16.67;
      last = ms;
      const diff = goal - time;
      time =
        running || Math.abs(diff) < 0.012 || !isVisible
          ? goal
          : time + diff * (1 - Math.exp(-dt / 67));
      const nextStep = pose(id, time);
      commitStep(nextStep);
      // The portrait crop follows the product rather than shrinking the whole slide.
      // Only mutate these CSS variables in portrait mode where they are actually read.
      if (!wide && (id === "web" || id === "ai" || id === "iot")) {
        const [start, end, second, finish] =
          id === "web"
            ? [1.25, 2.86, 5.15, 6.8]
            : id === "ai"
              ? [1.9, 3.15, 5.2, 6.25]
              : [1.8, 2.65, 5.15, 6.35];
        const ease = (n: number) => (1 - Math.cos(Math.PI * clamp(n))) / 2;
        const openVal = ease((time - start) / (end - start));
        const nextVal = ease((time - second) / (finish - second));
        if (Math.abs(openVal - lastOpenRef.current) > 0.0005) {
          lastOpenRef.current = openVal;
          viewport.style.setProperty("--open", String(openVal));
        }
        if (Math.abs(nextVal - lastNextRef.current) > 0.0005) {
          lastNextRef.current = nextVal;
          viewport.style.setProperty("--next", String(nextVal));
        }
      }
      if (id === "web") {
        commitPhase(
          time < 1.43
            ? "start"
            : time >= 2.82 && time < 5.4
              ? "player"
              : time > 6.75
                ? "pages"
                : "moving",
        );
        if (control) {
          control.value = String(time);
          control.style.setProperty("--filled", (time / 8.56) * 100 + "%");
        }
      }
      const play = running && distance > 0.001 && distance < 0.999 && isVisible;
      if (!play && !clip.paused) clip.pause();
      // Calling play before seek matters. currentTime resets readyState until
      // decoding catches up, otherwise rapid scroll events can starve play().
      if (play && clip.paused && clip.readyState >= 1 && allowPlay) {
        void clip.play().catch((reason: DOMException) => {
          if (reason.name !== "AbortError") allowPlay = false;
        });
      }
      seek();
      if (Math.abs(time - goal) > 0.001) frame = requestAnimationFrame(update);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function measure() {
      const y = scrollY;
      const topEdge = sceneTop - y;
      const bottomEdge = sceneBottom - y;
      if (
        !isVisible &&
        (topEdge > innerHeight + 10 || bottomEdge < stageTop - 10)
      ) {
        return;
      }
      isVisible = topEdge <= innerHeight && bottomEdge >= stageTop;
      distance = progressAt(stageTop - topEdge, travel);
      goal = frameTime(id, distance);
      clearTimeout(timer);
      if (!running && goal !== settled(id, goal)) {
        timer = window.setTimeout(() => {
          goal = settled(id, goal);
          last = performance.now();
          schedule();
        }, 175);
      }
      schedule();
    }

    function onResize() {
      measureBounds();
      measure();
    }

    const events = new AbortController();
    const opts = { signal: events.signal, passive: true };
    clip.addEventListener(
      "loadeddata",
      () => {
        clip.classList.add("decoded");
        schedule();
      },
      opts,
    );
    clip.addEventListener(
      "error",
      () => clip.classList.remove("decoded"),
      opts,
    );
    clip.addEventListener("seeked", seek, opts);
    if (clip.readyState >= 2) clip.classList.add("decoded");

    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(scene);
    window.addEventListener("resize", onResize, opts);
    window.addEventListener("scroll", measure, opts);

    measureBounds();
    measure();
    return () => {
      events.abort();
      resizeObserver.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      clip.pause();
    };
  }, [id, loadVideo, running, enabled, wide]);

  useEffect(() => {
    if (enabled) return;
    const panel = stage.current;
    if (!panel) return;
    panel.style.setProperty("--open", step > 0 ? "1" : "0");
    panel.style.setProperty("--next", step === 2 ? "1" : "0");
    video.current?.classList.remove("decoded");
    commitPhase(["start", "player", "pages"][step]);
    const control = panel.querySelector<HTMLInputElement>("[type=range]");
    if (control) {
      control.value = String(step * 4.28);
      control.style.setProperty("--filled", step * 50 + "%");
    }
  }, [enabled, step]);

  function jump(progress: number, instant = false) {
    if (!enabled) {
      commitStep(Math.round(progress * 2));
      return;
    }
    const scene = root.current!;
    const panel = stage.current!;
    const top =
      scrollY +
      scene.getBoundingClientRect().top -
      (parseFloat(getComputedStyle(panel).top) || 0);
    window.scrollTo({
      top: top + progress * (scene.offsetHeight - panel.offsetHeight),
      behavior: instant ? "instant" : "smooth",
    });
  }
  return { root, stage, video, step, phase, jump };
}
