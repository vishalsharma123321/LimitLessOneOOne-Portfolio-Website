import { Maximize, Minimize, Pause, Play } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { projects, sections, services } from "../../content/studio";
import { useFilm } from "../../motion/useFilm";
import type { Playback } from "../../motion/useWalkthrough";
import { scrollFraction, type SceneId } from "../../motion/timeline";
import { Dialog } from "../../components/Dialog";

const webSteps = [
  "Turn a visit into a booking.",
  "A slow stay in Goa.",
  "Choose your stay.",
];

export function Film({
  id,
  playback,
  loadVideo = true,
  isCurrent = false,
  preloadVideo = isCurrent,
}: {
  id: SceneId;
  playback: Playback;
  loadVideo?: boolean;
  isCurrent?: boolean;
  preloadVideo?: boolean;
}) {
  const { root, stage, video, step, phase, jump } = useFilm(
    id,
    playback,
    loadVideo,
  );
  const title = sections.find(([key]) => key === id)![1];
  const service = services.find((s) => s.id === id);
  const labels = service?.steps.map(([label]) => label) ?? webSteps;
  const [full, setFull] = useState(false);
  const [watch, setWatch] = useState(false);
  const play = playback.enabled ? playback.toggle : () => setWatch(true);
  useEffect(() => {
    const sync = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const toggleLabel = playback.running
    ? "Pause walkthrough"
    : playback.enabled
      ? "Play walkthrough from Casa Mar"
      : "Watch Casa Mar";
  const isWeb = id === "web";
  const activePlayer = phase === "player";
  const controls = (
    <div className="film-steps" role="group" aria-label={title + " stages"}>
      {labels.map((label, i) => (
        <button
          type="button"
          key={label}
          title={label}
          aria-label={label}
          aria-pressed={i === step}
          onClick={() => jump(i / 2)}
        />
      ))}
    </div>
  );
  return (
    <section
      className="film"
      id={id}
      ref={root}
      aria-labelledby={id + "-title"}
    >
      <div className="film-stage" data-step={step} ref={stage}>
        <div className="visually-hidden">
          <h2 id={id + "-title"}>{title}</h2>
          <p>Concept preview with placeholder imagery.</p>
          {service ? (
            service.steps.map(([label, desc]) => (
              <p key={label}>
                {label} {desc}
              </p>
            ))
          ) : (
            <p>
              {webSteps[0]} {projects[0].detail}
            </p>
          )}
        </div>
        {!playback.wide && (
          <div className="portrait-heading">
            <h2 aria-hidden="true">{title}</h2>
            <h3 key={step}>{labels[step]}</h3>
          </div>
        )}
        <div
          className="film-window"
          style={
            {
              "--ambient": 'url("./films/' + id + "-" + step + '.webp")',
            } as CSSProperties
          }
        >
          <div className="film-frame" data-phase={phase}>
            {/* Full-bleed product story, with usable stills before decoding and on media failure. */}
            {labels.map((label, i) => (
              <img
                className={step === i ? "current" : ""}
                loading={isCurrent || i === 0 ? "eager" : "lazy"}
                decoding="async"
                key={label}
                src={"./films/" + id + "-" + i + ".webp"}
                alt=""
              />
            ))}
            <video
              aria-hidden="true"
              ref={video}
              muted
              playsInline
              disablePictureInPicture
              preload={loadVideo ? (preloadVideo ? "auto" : "metadata") : "none"}
            >
              {loadVideo && playback.enabled && (
                <>
                  <source
                    src={"./films/" + id + ".mp4"}
                    type='video/mp4; codecs="avc1.64001F"'
                  />
                  <source src={"./films/" + id + ".webm"} type="video/webm" />
                </>
              )}
            </video>
            {playback.wide && controls}
            {id === "ai" && step !== 2 && (
              <button
                type="button"
                className={
                  "product-action " + (step === 0 ? "order" : "approve")
                }
                aria-label={
                  step === 0
                    ? "Open the sample order"
                    : "Approve the sample order"
                }
                onClick={() => jump(step === 0 ? 0.5 : 1)}
              />
            )}
            {id === "mobile" && step !== 2 && (
              <button
                type="button"
                className={"product-action " + (step === 0 ? "bouquet" : "add")}
                aria-label={
                  step === 0
                    ? "Choose Sunday blush in the demo"
                    : "Add the bouquet to the sample order"
                }
                onClick={() => jump(step === 0 ? 0.5 : 1)}
              />
            )}
            {isWeb && activePlayer && (
              <button
                type="button"
                className="product-action booking"
                aria-label="Explore Casa Mar booking screens"
                onClick={() => jump(1)}
              />
            )}
            {isWeb && (
              <>
                {phase === "start" && (
                  <button
                    data-playback
                    className="expand-play"
                    aria-label={toggleLabel}
                    onClick={play}
                  >
                    {playback.running ? (
                      <Pause fill="currentColor" />
                    ) : (
                      <Play fill="currentColor" />
                    )}
                  </button>
                )}
                <div
                  className="film-controls"
                  aria-hidden={!activePlayer}
                  inert={!activePlayer}
                >
                  <button data-playback aria-label={toggleLabel} onClick={play}>
                    {playback.running ? (
                      <Pause fill="currentColor" />
                    ) : (
                      <Play fill="currentColor" />
                    )}
                  </button>
                  <span>Casa Mar</span>
                  <input
                    type="range"
                    aria-label="Casa Mar preview position in seconds"
                    min={0}
                    max={8.56}
                    step={0.01}
                    defaultValue={0}
                    onInput={(e) =>
                      jump(
                        scrollFraction(id, e.currentTarget.valueAsNumber),
                        true,
                      )
                    }
                  />
                  {document.fullscreenEnabled && (
                    <button
                      aria-label={full ? "Exit fullscreen" : "Enter fullscreen"}
                      onClick={() => {
                        void (
                          full
                            ? document.exitFullscreen()
                            : document.documentElement.requestFullscreen()
                        ).catch(() => undefined);
                      }}
                    >
                      {full ? <Minimize /> : <Maximize />}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
        {!playback.wide && (
          <div className="portrait-caption">
            <p key={step}>{service?.steps[step][1] ?? projects[0].detail}</p>
            <div>
              {controls}
              <small>{service?.name ?? projects[0].name} · Concept</small>
            </div>
          </div>
        )}
      </div>
      {watch && (
        <Dialog title="Casa Mar preview" close={() => setWatch(false)}>
          <video
            controls
            muted
            autoPlay
            playsInline
            aria-label="Website preview from home to room booking"
          >
            <source src="./films/web.mp4" type="video/mp4" />
            <source src="./films/web.webm" type="video/webm" />
          </video>
        </Dialog>
      )}
    </section>
  );
}
export default Film;
