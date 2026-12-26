import { useEffect, useRef } from "react";
import { isSmoothScrolling } from "../../motion/useSmoothScroll";

// A projected grid of points. Drawing stays outside React's render loop.
export function SignalField() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = canvas.current!;
    const ctx = node.getContext("2d");
    if (!ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0,
      h = 0,
      frame = 0,
      visible = false,
      last = -100;
    let boxLeft = 0,
      boxTop = 0;
    let pointerDirty = false;
    let clientX = -500,
      clientY = -500;
    const pointer = { x: -500, y: -500 };
    const move = (e: PointerEvent) => {
      if (!visible || motion.matches || isSmoothScrolling) return;
      clientX = e.clientX;
      clientY = e.clientY;
      pointerDirty = true;
    };
    const leave = () => {
      pointerDirty = false;
      pointer.x = -500;
    };
    function paint(ms: number) {
      if (!ctx) return;
      if (pointerDirty) {
        pointerDirty = false;
        const box = node.getBoundingClientRect();
        boxLeft = box.left;
        boxTop = box.top;
        pointer.x = clientX - boxLeft;
        pointer.y = clientY - boxTop;
      }
      const time = motion.matches ? 0 : ms * 0.00045;
      ctx.clearRect(0, 0, w, h);
      const gap = w > 900 ? Math.max(8, w / 210) : 6;
      const rows = w > 900 ? 37 : 27;
      for (let j = 0; j < rows; j++) {
        const v = j / rows;
        ctx.beginPath();
        for (let i = -3; i < w / gap + 4; i++) {
          const x = gap * (i + v * 1.9 * Math.cos(time + 0.8));
          const u = x / w;
          const rise = w > 750 ? 0.57 * Math.pow(Math.max(u, 0), 4) : 0.04 * u;
          const wave =
            0.071 * Math.sin(u * 9.7 + time + v * 2) +
            0.06 * Math.cos(u * 15.5 - time * 0.7 - v * 3.2);
          let y = h * (0.945 - rise + wave + (v - 0.5) * (0.175 + 0.26 * u));
          if (!motion.matches && Math.abs(pointer.x - x) < 160) {
            const d = Math.hypot(pointer.x - x, pointer.y - y);
            if (d < 160) y += 28 * Math.cos(d / 29 - time * 3) * (1 - d / 160);
          }
          const size = (0.63 + v * 0.67) * (w > 750 ? 1 : 0.8);
          ctx.moveTo(x + size, y);
          ctx.arc(x, y, size, 0, Math.PI * 2);
        }
        ctx.fillStyle =
          "rgba(91,75,57," + (0.13 + 0.4 * Math.sin(Math.PI * v)) + ")";
        ctx.fill();
      }
    }
    function tick(ms: number) {
      // Keep the canvas crisp without competing with active scroll frames.
      const interval = isSmoothScrolling ? 1000 / 12 : 1000 / 25;
      if (ms - last >= interval) {
        paint(ms);
        last = ms;
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (visible && !motion.matches) frame = requestAnimationFrame(tick);
      else paint(0);
    }
    const resize = new ResizeObserver(() => {
      const scale = Math.min(1.5, devicePixelRatio);
      w = node.clientWidth;
      h = node.clientHeight;
      node.width = Math.round(w * scale);
      node.height = Math.round(h * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      paint(0);
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(node);
    resize.observe(node);
    motion.addEventListener("change", sync);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave, { passive: true });
    return () => {
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", sync);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
    };
  }, []);
  return <canvas ref={canvas} aria-hidden="true" className="field" />;
}
