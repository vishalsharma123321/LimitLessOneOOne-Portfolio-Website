import { lazy, Suspense } from "react";
import { ArrowUp } from "lucide-react";
import { Brand, FloatingIndex, Header } from "./components/Navigation";
import { Origin } from "./sections/origin/Origin";
import { useWalkthrough } from "./motion/useWalkthrough";
import { useSmoothScroll } from "./motion/useSmoothScroll";
import { useSectionChunks } from "./hooks/useSectionChunks";
import { sections, services } from "./content/studio";
import type { SceneId } from "./motion/timeline";
import { followPointer } from "./motion/followPointer";
// Keep section layout CSS eager so chunk placeholders match exact final heights (zero CLS).
import "./sections/services/film.css";
import "./sections/portfolio/portfolio.css";
import "./sections/connect/connect.css";
import "./styles/interaction.css";

const LazyFilm = lazy(() =>
  import("./sections/services/Film").then((m) => ({ default: m.Film })),
);
const LazyPortfolio = lazy(() =>
  import("./sections/portfolio/Portfolio").then((m) => ({
    default: m.Portfolio,
  })),
);
const LazyAbout = lazy(() =>
  import("./sections/portfolio/Portfolio").then((m) => ({ default: m.About })),
);
const LazyConnect = lazy(() =>
  import("./sections/connect/Connect").then((m) => ({ default: m.Connect })),
);

const filmIds: readonly SceneId[] = ["web", ...services.map((s) => s.id)];

function FilmPlaceholder({ id }: { id: SceneId }) {
  const title = sections.find(([key]) => key === id)![1];
  return (
    <section
      className="film"
      id={id}
      aria-labelledby={id + "-title"}
      data-chunk-state="deferred"
    >
      <div className="film-stage">
        <div className="visually-hidden">
          <h2 id={id + "-title"}>{title}</h2>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const playback = useWalkthrough();
  useSmoothScroll(playback.enabled, playback.running);
  const chunks = useSectionChunks(playback.enabled, playback.wide);

  return (
    <div
      onPointerMove={followPointer}
      className={
        (playback.wide ? "wide" : "portrait") +
        (playback.enabled ? "" : " manual")
      }
      data-playing={playback.running}
      data-chunk-window={chunks.window[0] + "-" + chunks.window[1]}
    >
      <a
        className="skip"
        href="#web"
        onClick={() => chunks.prioritize("web")}
      >
        Skip introduction
      </a>
      <Header
        playback={playback}
        active={chunks.active}
        onNavigate={chunks.prioritize}
      />
      <FloatingIndex
        active={chunks.active}
        visible={playback.wide && chunks.docked}
        onSelect={chunks.prioritize}
      />
      <main>
        <Origin
          active={chunks.active}
          showField={chunks.isMounted(0)}
          onNavigate={chunks.prioritize}
        />

        {filmIds.map((id, offset) => {
          const sectionIndex = 1 + offset;
          const mounted = chunks.isMounted(sectionIndex);
          const isCurrent = chunks.active === sectionIndex;
          const isNext =
            sectionIndex === chunks.active + chunks.direction;
          if (!mounted) return <FilmPlaceholder key={id} id={id} />;
          return (
            <Suspense key={id} fallback={<FilmPlaceholder id={id} />}>
              <LazyFilm
                id={id}
                playback={playback}
                loadVideo={chunks.isVideoActive(sectionIndex)}
                isCurrent={isCurrent}
                preloadVideo={isCurrent || isNext}
              />
            </Suspense>
          );
        })}

        {chunks.isMounted(5) ? (
          <Suspense
            fallback={
              <section
                id="work"
                className="collection"
                data-chunk-state="deferred"
              />
            }
          >
            <LazyPortfolio />
          </Suspense>
        ) : (
          <section
            id="work"
            className="collection"
            data-chunk-state="deferred"
          />
        )}

        {chunks.isMounted(6) ? (
          <Suspense
            fallback={<section id="about" data-chunk-state="deferred" />}
          >
            <LazyAbout />
          </Suspense>
        ) : (
          <section id="about" data-chunk-state="deferred" />
        )}

        {chunks.isMounted(7) ? (
          <Suspense
            fallback={<section id="connect" data-chunk-state="deferred" />}
          >
            <LazyConnect />
          </Suspense>
        ) : (
          <section id="connect" data-chunk-state="deferred" />
        )}

        <footer>
          <Brand onNavigate={chunks.prioritize} />
          <a href="#origin" onClick={() => chunks.prioritize("origin")}>
            Back to top <ArrowUp size={17} />
          </a>
        </footer>
      </main>
    </div>
  );
}
