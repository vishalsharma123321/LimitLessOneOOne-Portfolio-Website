import { useEffect, useRef, useState } from "react";
import { showcases } from "../../content/showcases";
import { clamp, progressAt } from "../../hooks/storyMath";
import type { SceneId } from "../../motion/timeline";
import type { Playback } from "../../motion/useWalkthrough";

function mapScrollToIndex(distance: number, maxIndex: number): number {
  // Brief hold cushions at both ends so the opening & closing frames settle cleanly.
  const padded = clamp((distance - 0.05) / 0.9);
  return padded * maxIndex;
}

function mapIndexToScroll(index: number, maxIndex: number): number {
  return 0.05 + (clamp(index / maxIndex) * 0.9);
}

export function Showcase({
  id,
  playback,
  isCurrent = false,
  preloadImages = isCurrent,
}: {
  id: SceneId;
  playback: Playback;
  isCurrent?: boolean;
  preloadImages?: boolean;
}) {
  const config = showcases[id];
  const count = config.items.length;
  const maxIndex = count - 1;

  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const scrimRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const sheenRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const seamRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const targetRef = useRef(0);

  const commitActive = (next: number) => {
    const clamped = Math.max(0, Math.min(maxIndex, next));
    if (activeRef.current !== clamped) {
      activeRef.current = clamped;
      setActive(clamped);
    }
  };

  useEffect(() => {
    const scene = rootRef.current;
    const stage = stageRef.current;
    if (!scene || !stage) return;

    const applyFrame = (t: number, railStepPx: number) => {
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${t / maxIndex})`;
      }
      commitActive(Math.round(t));

      if (config.variant === "rail") {
        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${-t * railStepPx}px, 0, 0)`;
        }
        for (let i = 0; i < count; i++) {
          const card = cardRefs.current[i];
          const img = imgRefs.current[i];
          const d = i - t;
          const abs = Math.abs(d);
          const scale = 1 - Math.min(abs, 1.8) * 0.11;
          const rotY = Math.max(-1.5, Math.min(1.5, d)) * -9;
          const y = Math.min(abs, 1.8) * 18;
          const opacity = Math.max(0.32, 1 - Math.min(abs, 1.8) * 0.34);
          if (card) {
            card.style.transform = `perspective(1200px) translate3d(0, ${y}px, 0) rotateY(${rotY}deg) scale(${scale})`;
            card.style.opacity = String(opacity);
          }
          if (img) {
            const px = Math.max(-1.5, Math.min(1.5, d)) * 5.2;
            img.style.transform = `scale(1.13) translate3d(${px}%, 0, 0)`;
          }
        }
        return;
      }

      if (config.variant === "deck") {
        for (let i = 0; i < count; i++) {
          const card = cardRefs.current[i];
          if (!card) continue;
          const d = i - t;
          if (d >= 0) {
            const depth = Math.min(d, 3);
            const y = -depth * 16;
            const z = -depth * 85;
            const scale = 1 - depth * 0.055;
            const rotZ =
              depth < 0.02
                ? 0
                : (i % 2 === 0 ? -1 : 1) * Math.min(depth, 2) * 2.2;
            const opacity = depth > 2.6 ? 0 : 1 - depth * 0.18;
            card.style.transform = `translate3d(0, ${y}px, ${z}px) rotateZ(${rotZ}deg) scale(${scale})`;
            card.style.opacity = String(opacity);
          } else {
            const lift = Math.min(-d, 1.35);
            const yPct = -lift * 108;
            const z = lift * 90;
            const rotX = lift * 16;
            const rotZ = (i % 2 === 0 ? -1 : 1) * lift * 5.5;
            const scale = 1 - lift * 0.07;
            const opacity = Math.max(0, 1 - lift * 1.15);
            card.style.transform = `translate3d(0, ${yPct}%, ${z}px) rotateX(${rotX}deg) rotateZ(${rotZ}deg) scale(${scale})`;
            card.style.opacity = String(opacity);
          }
          card.style.zIndex = String((count - i) * 10);
        }
        return;
      }

      if (config.variant === "shutter") {
        for (let i = 0; i < count; i++) {
          const card = cardRefs.current[i];
          const img = imgRefs.current[i];
          const scrim = scrimRefs.current[i];
          const seam = seamRefs.current[i];
          if (!card) continue;

          const reveal = i === 0 ? 1 : clamp(t - (i - 1));
          const nextReveal = i < maxIndex ? clamp(t - i) : 0;

          if (i === 0) {
            card.style.clipPath = "inset(0 0 0 0)";
          } else if (i === 1) {
            // Left -> right architectural curtain wipe.
            const right = (1 - reveal) * 100;
            card.style.clipPath = `inset(0 ${right}% 0 0)`;
            if (seam) {
              seam.style.opacity = reveal > 0.01 && reveal < 0.99 ? "1" : "0";
              seam.style.transform = `translate3d(${reveal * 100}%, 0, 0)`;
            }
          } else if (i === 2) {
            // Bottom -> top shutter rise.
            const top = (1 - reveal) * 100;
            card.style.clipPath = `inset(${top}% 0 0 0)`;
            if (seam) {
              seam.style.opacity = reveal > 0.01 && reveal < 0.99 ? "1" : "0";
              seam.style.transform = `translate3d(0, ${(1 - reveal) * 100}%, 0)`;
            }
          } else {
            // Right -> left curtain sweep.
            const left = (1 - reveal) * 100;
            card.style.clipPath = `inset(0 0 0 ${left}%)`;
            if (seam) {
              seam.style.opacity = reveal > 0.01 && reveal < 0.99 ? "1" : "0";
              seam.style.transform = `translate3d(${(1 - reveal) * 100}%, 0, 0)`;
            }
          }

          card.style.visibility = reveal <= 0.001 && i > 0 ? "hidden" : "visible";

          if (img) {
            const incomingScale = 1.13 - reveal * 0.13;
            const outScale = 1 - nextReveal * 0.05;
            const scale = i === 0 ? outScale : incomingScale * outScale;
            const driftX =
              i === 1 ? (1 - reveal) * -4 : i === 3 ? (1 - reveal) * 4 : 0;
            const driftY = i === 2 ? (1 - reveal) * 4 : 0;
            img.style.transform = `translate3d(${driftX}%, ${driftY}%, 0) scale(${scale})`;
          }
          if (scrim) {
            scrim.style.opacity = String(nextReveal * 0.34);
          }
        }
        return;
      }

      // variant === "orbit": 3D semicircular hardware turntable.
      for (let i = 0; i < count; i++) {
        const card = cardRefs.current[i];
        const sheen = sheenRefs.current[i];
        if (!card) continue;
        const d = i - t;
        const abs = Math.abs(d);
        const rad = Math.max(-1.8, Math.min(1.8, d)) * 0.62;
        const xPct = Math.sin(rad) * 86;
        const z = (Math.cos(rad) - 1) * 440;
        const y = Math.min(abs, 2) * 14;
        const rotY = Math.max(-1.6, Math.min(1.6, -d)) * 28;
        const scale = Math.max(0.62, 1 - Math.min(abs, 2.2) * 0.16);
        const opacity = Math.max(0.14, 1 - Math.min(abs, 2.2) * 0.36);

        card.style.transform = `translate3d(${xPct}%, ${y}px, ${z}px) rotateY(${rotY}deg) scale(${scale})`;
        card.style.opacity = String(opacity);
        card.style.zIndex = String(Math.round(100 - abs * 20));
        if (sheen) {
          sheen.style.transform = `translate3d(${d * -70}%, 0, 0) skewX(-18deg)`;
          sheen.style.opacity = String(Math.max(0, 0.55 - abs * 0.25));
        }
      }
    };

    // Reduced-motion / short-viewport mode: instant button-driven crossfade without scroll scrubbing.
    if (!playback.enabled) {
      applyFrame(activeRef.current, 0);
      return;
    }

    let sceneTop = 0;
    let sceneBottom = 0;
    let stageTop = 0;
    let travel = 0;
    let railStepPx = 0;
    let current = 0;
    let target = 0;
    let lastMs = 0;
    let frame = 0;

    function measureBounds() {
      const rect = scene!.getBoundingClientRect();
      sceneTop = rect.top + scrollY;
      sceneBottom = rect.bottom + scrollY;
      stageTop = parseFloat(getComputedStyle(stage!).top) || 0;
      travel = Math.max(0, scene!.offsetHeight - stage!.offsetHeight);
      if (config.variant === "rail") {
        const first = cardRefs.current[0];
        const second = cardRefs.current[1];
        if (first && second) {
          railStepPx = second.offsetLeft - first.offsetLeft;
        } else if (first) {
          railStepPx = first.offsetWidth;
        }
      }
    }

    function tick(ms: number) {
      frame = 0;
      const dt = lastMs ? Math.min(64, ms - lastMs) : 16.67;
      lastMs = ms;
      const diff = target - current;
      if (playback.running || Math.abs(diff) < 0.0008) {
        current = target;
      } else {
        current += diff * (1 - Math.exp(-dt / 82));
      }
      applyFrame(current, railStepPx);
      if (Math.abs(target - current) >= 0.0008) {
        frame = requestAnimationFrame(tick);
      } else {
        lastMs = 0;
      }
    }

    function onScroll() {
      const y = scrollY;
      const topEdge = sceneTop - y;
      const bottomEdge = sceneBottom - y;
      if (topEdge > innerHeight * 1.1 && current === 0) return;
      if (bottomEdge < stageTop - innerHeight * 0.1 && current === maxIndex)
        return;
      const distance = progressAt(stageTop - topEdge, travel);
      target = mapScrollToIndex(distance, maxIndex);
      targetRef.current = target;
      if (!frame) frame = requestAnimationFrame(tick);
    }

    function onResize() {
      measureBounds();
      onScroll();
      applyFrame(current, railStepPx);
    }

    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(scene);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    measureBounds();
    const initialDistance = progressAt(stageTop - (sceneTop - scrollY), travel);
    current = mapScrollToIndex(initialDistance, maxIndex);
    target = current;
    applyFrame(current, railStepPx);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [config.variant, count, maxIndex, playback.enabled, playback.running]);

  // Keep reduced-motion button clicks in sync with the frame renderer.
  useEffect(() => {
    if (playback.enabled) return;
    if (config.variant === "rail" && trackRef.current) {
      const first = cardRefs.current[0];
      const second = cardRefs.current[1];
      const step =
        first && second
          ? second.offsetLeft - first.offsetLeft
          : (first?.offsetWidth ?? 0);
      trackRef.current.style.transform = `translate3d(${-active * step}px, 0, 0)`;
    }
    for (let i = 0; i < count; i++) {
      const card = cardRefs.current[i];
      if (!card) continue;
      if (config.variant === "shutter") {
        card.style.clipPath = "inset(0 0 0 0)";
        card.style.visibility = i === active ? "visible" : "hidden";
      } else if (config.variant === "deck" || config.variant === "orbit") {
        card.style.opacity = i === active ? "1" : "0";
        card.style.transform = i === active ? "none" : "scale(0.95)";
        card.style.zIndex = i === active ? "20" : "1";
      } else {
        card.style.opacity = i === active ? "1" : "0.4";
        card.style.transform = i === active ? "none" : "scale(0.92)";
      }
    }
    if (progressRef.current) {
      progressRef.current.style.transform = `scaleX(${active / maxIndex})`;
    }
  }, [active, config.variant, count, maxIndex, playback.enabled]);

  function jumpTo(index: number) {
    commitActive(index);
    if (!playback.enabled) return;
    const scene = rootRef.current;
    const stage = stageRef.current;
    if (!scene || !stage) return;
    const stageTop = parseFloat(getComputedStyle(stage).top) || 0;
    const sceneTop = scrollY + scene.getBoundingClientRect().top - stageTop;
    const travel = Math.max(0, scene.offsetHeight - stage.offsetHeight);
    window.scrollTo({
      top: sceneTop + mapIndexToScroll(index, maxIndex) * travel,
      behavior: "smooth",
    });
  }

  const currentItem = config.items[active];
  const loadingMode = isCurrent || preloadImages ? "eager" : "lazy";

  return (
    <section
      className={`film showcase showcase-${config.variant}`}
      id={id}
      ref={rootRef}
      aria-labelledby={id + "-title"}
      data-active={active}
    >
      <div className="film-stage showcase-stage" ref={stageRef}>
        <div className="showcase-top">
          <div className="showcase-heading">
            <span className="showcase-num">{config.number}</span>
            <div>
              <h2 id={id + "-title"}>{config.title}</h2>
              <p className="showcase-sub">{config.subtitle}</p>
            </div>
          </div>
          <div className="showcase-meta" aria-live="polite">
            <div className="showcase-counter">
              <strong>0{active + 1}</strong>
              <span>/ 0{count}</span>
            </div>
            <div className="showcase-now" key={active}>
              <span className="showcase-tag">{currentItem.tag}</span>
              <h3>{currentItem.title}</h3>
              <p>{currentItem.caption}</p>
            </div>
          </div>
        </div>

        <div className={`showcase-viewport viewport-${config.variant}`}>
          {config.variant === "rail" ? (
            <div className="rail-track" ref={trackRef}>
              {config.items.map((item, i) => (
                <figure
                  className="showcase-card rail-card"
                  key={item.src}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  onClick={() => jumpTo(i)}
                >
                  <div className="card-media">
                    <img
                      src={item.src}
                      alt={`${item.title} — ${item.caption}`}
                      loading={loadingMode}
                      decoding="async"
                      ref={(el) => {
                        imgRefs.current[i] = el;
                      }}
                    />
                  </div>
                  <figcaption>
                    <span>
                      0{i + 1} &nbsp; {item.tag}
                    </span>
                    <b>{item.title}</b>
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : config.variant === "deck" ? (
            <div className="deck-stack">
              {config.items.map((item, i) => (
                <figure
                  className="showcase-card deck-card"
                  key={item.src}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  onClick={() => jumpTo(Math.min(maxIndex, i + (i === active ? 1 : 0)))}
                >
                  <div className="card-media">
                    <img
                      src={item.src}
                      alt={`${item.title} — ${item.caption}`}
                      loading={loadingMode}
                      decoding="async"
                    />
                  </div>
                </figure>
              ))}
            </div>
          ) : config.variant === "shutter" ? (
            <div className="shutter-frame">
              {config.items.map((item, i) => (
                <figure
                  className="showcase-card shutter-layer"
                  key={item.src}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                >
                  <img
                    src={item.src}
                    alt={`${item.title} — ${item.caption}`}
                    loading={loadingMode}
                    decoding="async"
                    ref={(el) => {
                      imgRefs.current[i] = el;
                    }}
                  />
                  <span
                    className="shutter-scrim"
                    aria-hidden="true"
                    ref={(el) => {
                      scrimRefs.current[i] = el;
                    }}
                  />
                </figure>
              ))}
              {[1, 2, 3].map((i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`shutter-seam seam-${i === 2 ? "h" : "v"}`}
                  ref={(el) => {
                    seamRefs.current[i] = el;
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="orbit-stage">
              {config.items.map((item, i) => (
                <figure
                  className="showcase-card orbit-card"
                  key={item.src}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  onClick={() => jumpTo(i)}
                >
                  <div className="card-media">
                    <img
                      src={item.src}
                      alt={`${item.title} — ${item.caption}`}
                      loading={loadingMode}
                      decoding="async"
                    />
                    <span
                      className="orbit-sheen"
                      aria-hidden="true"
                      ref={(el) => {
                        sheenRefs.current[i] = el;
                      }}
                    />
                  </div>
                </figure>
              ))}
            </div>
          )}
        </div>

        <div className="showcase-bottom">
          <div className="showcase-nav" role="group" aria-label={config.title + " projects"}>
            {config.items.map((item, i) => (
              <button
                type="button"
                key={item.title}
                aria-pressed={active === i}
                onClick={() => jumpTo(i)}
              >
                <span>0{i + 1}</span>
                <b>{item.title}</b>
              </button>
            ))}
          </div>
          <div className="showcase-track" aria-hidden="true">
            <div className="showcase-fill" ref={progressRef} />
          </div>
        </div>
      </div>
    </section>
  );
}
export default Showcase;
