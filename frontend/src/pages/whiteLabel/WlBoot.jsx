// "Opening virtual visit": the spinner and the three-line checklist, driven by the real sign-in. The server does the
// hand-off and the coverage check in one request, so: line 1 runs from the start, line 2 starts running if the answer
// takes longer than a moment, and all three are ticked when the session is ready (Shell keeps this screen for a short
// beat so the ticks can be read).
import { useEffect, useState } from "react";
import { fetchPartnerPublic } from "../../api/whiteLabelApi";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { SECOND_LINE_AFTER_MS, bootProgress } from "../../utils/whiteLabel/bootProgress";

const LINES = ["Secure hand-off from the app", "Checking your coverage", "Coverage confirmed"];

export default function WlBoot({ ready = false, brand }) {
  const { slug, branding } = useWhiteLabel();
  const [waited, setWaited] = useState(0);
  const [name, setName] = useState(branding?.name || "");

  useEffect(() => {
    const timer = setTimeout(() => setWaited(SECOND_LINE_AFTER_MS), SECOND_LINE_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  // The partner's name (and colours, through `brand`) for the greeting line: best effort, the page works without it.
  useEffect(() => {
    let live = true;
    fetchPartnerPublic(slug).then(
      (p) => live && setName(p.name || ""),
      () => {}
    );
    return () => {
      live = false;
    };
  }, [slug]);

  const done = bootProgress({ ready, waitedMs: waited });
  return (
    <div className="pad boot" role="status" aria-live="polite" data-brand={brand ? "set" : undefined} style={{ textAlign: "center", paddingTop: 56 }}>
      <div className="spin" />
      <h2>Opening virtual visit</h2>
      <p className="sub">You&apos;re already signed in{name ? ` to ${name}` : ""}. No new account needed.</p>
      <ul className="cl">
        {LINES.map((line, i) => (
          <li key={line} className={done > i ? "ok" : done === i ? "run" : ""}>
            <span />
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}
