import type { PointerEvent } from "react";
import { isSmoothScrolling } from "./useSmoothScroll";

const motion = matchMedia(
  "(prefers-reduced-motion: no-preference) and (any-hover: hover)",
);

let pending = 0;
let lastTarget: Element | null = null;
let lastX = 0;
let lastY = 0;

function flush() {
  pending = 0;
  if (!lastTarget || isSmoothScrolling) return;
  const surface = lastTarget.closest<HTMLElement>(
    "form, .hero .index, .index-dock",
  );
  const control = lastTarget.closest<HTMLElement>("a,button,fieldset span");
  for (const node of [surface, control]) {
    if (!node) continue;
    const rect = node.getBoundingClientRect();
    const x = lastX - rect.left;
    const y = lastY - rect.top;
    node.style.setProperty("--light-x", x + "px");
    node.style.setProperty("--light-y", y + "px");
    if (surface === node) {
      node.style.setProperty("--tilt-x", (0.5 - y / rect.height) * 2 + "deg");
      node.style.setProperty("--tilt-y", (x / rect.width - 0.5) * 2.4 + "deg");
    }
  }
}

// A single delegated listener works for controls mounted inside dialogs as well.
export function followPointer(event: PointerEvent<HTMLDivElement>) {
  if (
    isSmoothScrolling ||
    !motion.matches ||
    event.pointerType === "touch" ||
    !(event.target instanceof Element)
  )
    return;
  lastTarget = event.target;
  lastX = event.clientX;
  lastY = event.clientY;
  if (!pending) pending = requestAnimationFrame(flush);
}
