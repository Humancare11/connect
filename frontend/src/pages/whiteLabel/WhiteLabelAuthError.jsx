import { screenFor } from "../../utils/whiteLabel/errorScreens";
import { useWhiteLabel } from "../../context/WhiteLabelContext";

export default function WhiteLabelAuthError() {
  const { errorCode, branding, retry, close } = useWhiteLabel();
  const screen = screenFor(errorCode);
  return (
    <main className="wl-center" role="alert">
      <div className="wl-bigicon" aria-hidden="true">!</div>
      <h1>{screen.title}</h1>
      <p>{screen.body}</p>
      {branding?.name && (
        <div className="wl-partner"><i />{branding.name}</div>
      )}
      <div className="wl-btns">
        {screen.retry && <button type="button" className="wl-big" onClick={retry}>Try again</button>}
        <button type="button" className={screen.retry ? "wl-ghost" : "wl-big"} onClick={() => close("error")}>Close</button>
      </div>
    </main>
  );
}
