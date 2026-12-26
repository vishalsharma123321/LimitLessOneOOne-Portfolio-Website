import { useEffect } from "react";

// Lightweight global flag so pointer-follow effects skip layout reads during active scroll glides.
export let isSmoothScrolling = false;

function hasScrollableAncestor(target: EventTarget | null, deltaY: number) {
  let node = target instanceof Element ? target : null;
  while (node && node !== document.documentElement && node !== document.body) {
    if (node instanceof HTMLTextAreaElement || node instanceof HTMLSelectElement) {
      if (node.scrollHeight > node.clientHeight + 1) {
        if (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1)
          return true;
        if (deltaY < 0 && node.scrollTop > 1) return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

/**
 * Crisp, zero-dependency smooth wheel scrolling tuned for discrete mouse wheels
 * (especially on Windows) while leaving precision trackpad momentum, keyboard
 * navigation, scrollbar dragging, dialogs, and walkthrough playback native.
 */
export function useSmoothScroll(enabled: boolean, walkthroughRunning: boolean) {
  useEffect(() => {
    if (!enabled || walkthroughRunning) {
      isSmoothScrolling = false;
      return;
    }

    let current = window.scrollY;
    let target = current;
    let lastWritten = current;
    let lastTime = 0;
    let frame = 0;
    let maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    let wheelBurst = 0;
    let lastWheelAt = 0;

    function updateBounds() {
      maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      if (target > maxScroll) target = maxScroll;
      if (current > maxScroll) current = maxScroll;
    }

    function stop() {
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      isSmoothScrolling = false;
      current = window.scrollY;
      target = current;
      lastWritten = current;
      lastTime = 0;
    }

    function step(now: number) {
      frame = 0;
      const dt = lastTime ? Math.min(64, now - lastTime) : 16.67;
      lastTime = now;

      const diff = target - current;
      if (Math.abs(diff) < 0.6) {
        current = target;
        lastWritten = current;
        window.scrollTo({ top: current, behavior: "instant" });
        isSmoothScrolling = false;
        lastTime = 0;
        return;
      }

      // Responsive exponential glide (~78ms time constant): smooth yet snappy.
      const factor = 1 - Math.exp(-dt / 78);
      current += diff * factor;
      lastWritten = current;
      window.scrollTo({ top: current, behavior: "instant" });
      frame = requestAnimationFrame(step);
    }

    function onWheel(event: WheelEvent) {
      // Allow browser zoom, horizontal scroll, and open modal dialogs natively.
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.defaultPrevented ||
        document.querySelector("dialog[open]")
      ) {
        stop();
        return;
      }

      const rawDelta =
        event.deltaMode === 1
          ? event.deltaY * 36
          : event.deltaMode === 2
            ? event.deltaY * window.innerHeight
            : event.deltaY;

      if (rawDelta === 0) return;

      // Never hijack inner scrollable containers (e.g. textareas).
      if (hasScrollableAncestor(event.target, rawDelta)) {
        stop();
        return;
      }

      const now = performance.now();
      const gap = now - lastWheelAt;
      lastWheelAt = now;

      // Precision trackpads send rapid small continuous pixel deltas.
      // Let native compositor handle them directly for zero added latency.
      const isLikelyTrackpad =
        event.deltaMode === 0 &&
        Math.abs(event.deltaY) < 42 &&
        (Math.abs(event.deltaX) > 0 || gap < 30 || wheelBurst > 2);

      if (isLikelyTrackpad) {
        wheelBurst = Math.min(10, wheelBurst + 1);
        stop();
        return;
      }
      if (gap > 160) wheelBurst = 0;

      event.preventDefault();
      updateBounds();

      if (!frame) {
        current = window.scrollY;
        target = current;
        lastWritten = current;
        lastTime = 0;
      }

      // Clamp extreme wheel spikes slightly while preserving responsive fast flicks.
      const clampedDelta = Math.max(-420, Math.min(420, rawDelta));
      target = Math.max(0, Math.min(maxScroll, target + clampedDelta));
      isSmoothScrolling = true;
      if (!frame) frame = requestAnimationFrame(step);
    }

    function onNativeScroll() {
      // If something else scrolled the page (scrollbar drag, keyboard, anchor link,
      // Film.jump), sync immediately and stop fighting it.
      if (frame && Math.abs(window.scrollY - lastWritten) > 2) {
        stop();
      } else if (!frame) {
        current = window.scrollY;
        target = current;
        lastWritten = current;
      }
    }

    const resizeObserver = new ResizeObserver(updateBounds);
    resizeObserver.observe(document.documentElement);

    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener("wheel", onWheel, { passive: false, signal });
    window.addEventListener("scroll", onNativeScroll, { passive: true, signal });
    window.addEventListener("resize", updateBounds, { passive: true, signal });
    window.addEventListener("pointerdown", stop, { passive: true, signal });
    window.addEventListener("touchstart", stop, { passive: true, signal });
    window.addEventListener(
      "keydown",
      (e) => {
        if (
          [
            "ArrowUp",
            "ArrowDown",
            "PageUp",
            "PageDown",
            "Home",
            "End",
            " ",
          ].includes(e.key)
        ) {
          stop();
        }
      },
      { passive: true, signal },
    );

    return () => {
      stop();
      controller.abort();
      resizeObserver.disconnect();
    };
  }, [enabled, walkthroughRunning]);
}
