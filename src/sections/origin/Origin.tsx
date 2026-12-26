import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Index } from "../../components/Navigation";
import { SignalField } from "./SignalField";
import "./origin.css";

export function Origin({
  active = 0,
  showField = true,
  onNavigate,
}: {
  active?: number;
  showField?: boolean;
  onNavigate?: (id: string) => void;
}) {
  return (
    <section id="origin" className="hero">
      {showField && <SignalField />}
      <div className="hero-copy">
        <p className="eyebrow">
          Technology &amp; Digital Solutions Architecture
        </p>
        <h1>
          No artificial
          <br />
          boundaries.
          <br />
          <span>
            Just engineered
            <br />
            reality.
          </span>
        </h1>
        <p className="lede">
          Web platforms, mobile apps, AI automation, cloud systems, and custom
          IoT—engineered under one roof.
        </p>
        <a
          href="#connect"
          className="pill mobile-cta"
          onClick={() => onNavigate?.("connect")}
        >
          Initiate project <ArrowUpRight size={18} />
        </a>
      </div>
      <Index active={active} onSelect={onNavigate} />
      <a
        href="#web"
        className="round glass down"
        aria-label="Explore Web Systems"
        onClick={() => onNavigate?.("web")}
      >
        <ArrowDown />
      </a>
    </section>
  );
}
