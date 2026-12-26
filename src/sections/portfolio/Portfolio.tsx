import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Dialog } from "../../components/Dialog";
import { projects } from "../../content/studio";

function useReveal() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const target = ref.current!;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const inTour = target.closest('.wide[data-playing="true"]');
        const ready =
          entry.isIntersecting && (!inTour || entry.intersectionRatio >= 0.968);
        if (ready) target.classList.add("revealed");
        else if (!entry.isIntersecting) target.classList.remove("revealed");
      },
      { threshold: [0, 0.1, 0.97] },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  return ref;
}

export function Portfolio() {
  const [selected, setSelected] = useState<(typeof projects)[number] | null>(
    null,
  );
  const ref = useReveal();
  return (
    <section id="work" className="collection" ref={ref}>
      <i className="caption">Concept · Placeholder</i>
      <h2>Selected work</h2>
      <p>Concept projects · Placeholder imagery</p>
      <div className="gallery">
        {projects.map((project) => (
          <button
            key={project.name}
            onClick={() => setSelected(project)}
            aria-haspopup="dialog"
          >
            <div>
              <img
                loading="lazy"
                decoding="async"
                src={"./media/" + project.image + ".webp"}
                alt=""
              />
            </div>
            <span>
              <b>{project.name}</b> / {project.category} <ArrowUpRight />
            </span>
          </button>
        ))}
      </div>
      {selected && (
        <Dialog title={selected.name} close={() => setSelected(null)}>
          <article className="detail">
            <img alt="" src={"./media/" + selected.image + ".webp"} />
            <div>
              <span className="eyebrow">Concept / {selected.category}</span>
              <h2>{selected.name}</h2>
              <p className="description">{selected.detail}</p>
              <a
                className="text-link"
                href={"#" + selected.section}
                onClick={() => setSelected(null)}
              >
                Explore the demo <ArrowUpRight />
              </a>
            </div>
          </article>
        </Dialog>
      )}
    </section>
  );
}

export function About() {
  const ref = useReveal();
  return (
    <section id="about" ref={ref}>
      <div className="logos">
        <span>Logo placeholders</span>
        <div aria-hidden="true">
          <div className="track">
            {[0, 1].map((i) => (
              <div key={i} className="marks">
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="about-body">
        <div>
          <p className="eyebrow">06 &nbsp; About Us</p>
          <h2>
            One team,
            <br />
            from screen
            <br />
            to sensor.
          </h2>
          <p className="description">
            We design websites, build apps and connect the tools your team uses
            every day.
          </p>
        </div>
        <figure>
          <img
            alt="Concept of a design team reviewing interface sketches and a sensor prototype"
            src="./media/team.webp"
            loading="lazy"
            decoding="async"
          />
          <figcaption>Placeholder image</figcaption>
        </figure>
      </div>
    </section>
  );
}
