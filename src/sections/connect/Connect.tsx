import { useEffect, useState, useRef, type FormEvent } from "react";
import { ArrowUpRight, Check, Copy, Download } from "lucide-react";
import { Dialog } from "../../components/Dialog";
import { SignalField } from "../origin/SignalField";
import { formatBrief, mailLink } from "./brief";

const address = import.meta.env.VITE_CONTACT_EMAIL?.trim();
const options = ["Web", "Mobile", "IT, Cloud & AI", "IoT"];

function BriefPreview({ text, close }: { text: string; close: () => void }) {
  const [message, setMessage] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Brief copied.");
    } catch {
      setMessage("Select the text above to copy it, or download your brief.");
    }
  }
  return (
    <Dialog title="Your project brief" close={close}>
      <div className="summary">
        <h2>Your project brief</h2>
        <p>
          Nothing has been sent.{" "}
          {address
            ? "Open your email app to send it."
            : "Copy or download your brief to share with the team."}
        </p>
        <textarea
          aria-label="Prepared project brief"
          readOnly
          value={text}
          onFocus={(e) => e.target.select()}
        />
        <div>
          {address && (
            <a className="pill" href={mailLink(address, text)}>
              Open email <ArrowUpRight size={18} />
            </a>
          )}
          <button className="pill" onClick={copy}>
            Copy brief <Copy size={17} />
          </button>
          <a
            download="Project-brief.txt"
            className="text-link"
            href={"data:text/plain;charset=utf-8," + encodeURIComponent(text)}
          >
            Download <Download size={17} />
          </a>
        </div>
        <p role="status">{message}</p>
      </div>
    </Dialog>
  );
}

export function Connect() {
  const [brief, setBrief] = useState("");
  const [heading, setHeading] = useState(true);
  const ref = useRef<HTMLElement>(null);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (editing) return;
    let timer = 0;
    const el = ref.current!;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio > 0.52) {
          if (timer) return;
          el.classList.add("entered");
          if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          timer = window.setTimeout(() => setHeading(false), 1850);
        } else if (!entry.isIntersecting) {
          clearTimeout(timer);
          timer = 0;
          setHeading(true);
          el.classList.remove("entered");
        }
      },
      { threshold: [0, 0.55] },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [editing]);
  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = {
      services: form.getAll("services").map(String),
      email: String(form.get("email")),
      organisation: String(form.get("organisation")),
      description: String(form.get("description")),
    };
    const field = event.currentTarget.querySelector("textarea")!;
    if (!data.description.trim()) {
      field.setCustomValidity("Please describe your project.");
      field.reportValidity();
      return;
    }
    setBrief(formatBrief(data));
  }
  return (
    <section id="connect" ref={ref}>
      <SignalField />
      <div>
        <h2 key={String(heading)}>
          {heading ? (
            <>
              Have a project
              <br />
              in mind?
            </>
          ) : (
            <>
              What would you
              <br />
              like to build?
            </>
          )}
        </h2>
        <p className="description">Tell us where you’re starting.</p>
      </div>
      <form
        className="glass"
        onSubmit={prepare}
        onFocus={() => {
          ref.current?.classList.add("entered");
          setEditing(true);
        }}
      >
        <fieldset>
          <legend>Project type (select one or more)</legend>
          {options.map((option) => (
            <label key={option}>
              <input
                type="checkbox"
                name="services"
                value={option}
                defaultChecked={option === "Web"}
              />
              <span className="glass">
                <Check size={15} />
                {option}
              </span>
            </label>
          ))}
        </fieldset>
        <div className="row">
          <label>
            <span className="field-label">Organisation</span>
            <input
              name="organisation"
              autoComplete="organization"
              maxLength={100}
              placeholder="Organisation"
            />
          </label>
          <label>
            <span className="field-label">Work email</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="Work email"
              maxLength={150}
              required
            />
          </label>
        </div>
        <label>
          <span className="field-label">Project description</span>
          <textarea
            name="description"
            required
            rows={4}
            maxLength={1200}
            placeholder="Project description"
            onChange={(e) => e.target.setCustomValidity("")}
          />
        </label>
        <button className="pill">
          Prepare enquiry <ArrowUpRight size={18} />
        </button>
        <small>
          {address
            ? "Review your brief before opening your email app."
            : "Create a brief to copy or download. No data is sent."}
        </small>
      </form>
      {brief && <BriefPreview text={brief} close={() => setBrief("")} />}
    </section>
  );
}
