// The parts of the call screen that SHOW the live transcript. Each one reads the engine's state itself (useTranscriptionState), so when a
// caption or a subtitle changes only these small components render again, not the whole call page. `handle` is what the page got from
// useTranscriptionEngine(): { active, actions, subscribe, getState }.
import { useTranscriptionState } from "./useTranscription.js";
import { LanguageButton, TranscriptButton } from "./ControlButtons.jsx";
import LanguagePanel from "./LanguagePanel.jsx";
import TranscriptPanel from "./TranscriptPanel.jsx";
import TranscriptionOverlay from "./TranscriptionOverlay.jsx";
import TranscriptionBoundary from "./TranscriptionBoundary.jsx";

// The LANGUAGE and TRANSCRIPT buttons of the control bar. trPanel: "language" | "transcript" | null.
export function TranscriptButtons({ handle, trPanel, setTrPanel }) {
  const state = useTranscriptionState(handle);
  if (state.consent && state.consent.status !== "on") return null; // the buttons come with the transcript, not before
  return (
    <>
      <LanguageButton
        language={state.readLang}
        open={trPanel === "language"}
        onClick={() => setTrPanel((p) => (p === "language" ? null : "language"))}
      />
      <TranscriptButton open={trPanel === "transcript"} onClick={() => setTrPanel((p) => (p === "transcript" ? null : "transcript"))} />
    </>
  );
}

// The badge, notice, hints and subtitles over the video.
export function TranscriptionLayer({ handle, role, ownLanguageCode }) {
  const state = useTranscriptionState(handle);
  return (
    <TranscriptionBoundary phase={state.phase}>
      <TranscriptionOverlay state={state} actions={handle.actions} role={role} ownLanguageCode={ownLanguageCode} />
    </TranscriptionBoundary>
  );
}

// The side panel that is open, if any.
export function TranscriptionPanels({ handle, trPanel, onClose }) {
  const state = useTranscriptionState(handle);
  if (trPanel === "language") {
    return (
      <TranscriptionBoundary>
        <LanguagePanel open onClose={onClose} state={state} actions={handle.actions} />
      </TranscriptionBoundary>
    );
  }
  if (trPanel === "transcript") {
    return (
      <TranscriptionBoundary>
        <TranscriptPanel open onClose={onClose} state={state} />
      </TranscriptionBoundary>
    );
  }
  return null;
}
