import { screenFor } from "../../utils/whiteLabel/errorScreens";
import { useWhiteLabel } from "../../context/WhiteLabelContext";

// The failure screens (link expired, not covered, session ended, ...) in the phone design. Wording comes from
// utils/whiteLabel/errorScreens.js.
export default function WhiteLabelAuthError() {
  const { errorCode, branding, retry, close } = useWhiteLabel();
  const screen = screenFor(errorCode);
  return (
    <main className="pad failure" role="alert">
      <div className="bigicon" aria-hidden="true">!</div>
      <h2>{screen.title}</h2>
      <p>{screen.body}</p>
      {branding?.name && <div className="partner">{branding.name}</div>}
      <div className="btns">
        {screen.retry && <button type="button" className="btn" onClick={retry}>Try again</button>}
        <button type="button" className={screen.retry ? "btn ghost" : "btn"} onClick={() => close("error")}>Close</button>
      </div>
    </main>
  );
}
