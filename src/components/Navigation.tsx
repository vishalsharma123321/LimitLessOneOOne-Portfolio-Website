import { useState } from "react";
import type { Playback } from "../motion/useWalkthrough";
import { ArrowUpRight, Menu, Play, Pause, ChevronDown } from "lucide-react";
import { sections } from "../content/studio";
import { Dialog } from "./Dialog";

export function Brand({ onNavigate }: { onNavigate?: (id: string) => void }) {
  return (
    <a className="brand" href="#origin" onClick={() => onNavigate?.("origin")}>
      <img alt="" src="./mark.svg" width="40" height="32" />
      LimitLessOneOOne
    </a>
  );
}
export function Index({
  active = 0,
  onSelect,
}: {
  active?: number;
  onSelect?: (id: string) => void;
}) {
  return (
    <nav aria-label="Page sections" className="index glass">
      {sections.map(([id, label], i) => (
        <a
          key={id}
          href={"#" + id}
          aria-current={active === i ? "location" : undefined}
          onClick={() => onSelect?.(id)}
        >
          <span>0{i}</span>
          {label}
        </a>
      ))}
    </nav>
  );
}
export function FloatingIndex({
  active,
  visible,
  onSelect,
}: {
  active: number;
  visible: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <nav
      aria-label="Quick section navigation"
      className="index glass index-dock"
      data-visible={visible}
      aria-hidden={!visible}
      inert={!visible}
    >
      {sections.map(([id, label], i) => (
        <a
          key={id}
          href={"#" + id}
          aria-current={active === i ? "location" : undefined}
          aria-label={"0" + i + " " + label}
          onClick={() => onSelect(id)}
        >
          <span className="dock-num">0{i}</span>
          <strong className="dock-label">{label}</strong>
        </a>
      ))}
    </nav>
  );
}
export function Header({
  playback,
  active,
  onNavigate,
}: {
  playback: Playback;
  active: number;
  onNavigate: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <header>
      <Brand onNavigate={onNavigate} />
      <button
        className="jump glass"
        onClick={() => setOpen(true)}
        aria-label="Open navigation"
        aria-expanded={open}
      >
        <span>
          0{active} &nbsp; / &nbsp; {sections[active][1]}
        </span>
        <ChevronDown size={15} />
        <Menu className="hamburger" />
      </button>
      {playback.enabled && (
        <button
          className="preview"
          data-playback
          aria-label={
            playback.running ? "Pause concept preview" : "Play concept preview"
          }
          title="Play the 61-second scroll walkthrough"
          onClick={playback.toggle}
        >
          {playback.running ? (
            <Pause size={15} fill="currentColor" />
          ) : (
            <Play size={15} fill="currentColor" />
          )}
          <span>{playback.running ? "Pause preview" : "Concept preview"}</span>
        </button>
      )}
      <a
        className="pill"
        href="#connect"
        onClick={() => onNavigate("connect")}
      >
        <span>Initiate project</span>
        <span className="short-label">Project</span> <ArrowUpRight size={18} />
      </a>
      {open && (
        <Dialog title="Navigation" close={() => setOpen(false)}>
          <Index
            active={active}
            onSelect={(id) => {
              onNavigate(id);
              setOpen(false);
            }}
          />
        </Dialog>
      )}
    </header>
  );
}
