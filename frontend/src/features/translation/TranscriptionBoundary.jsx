// A rendering error in the transcript UI must never take the call screen down with it. Whatever crashes inside is removed; where
// `phase` is given (around the overlay) the plain "Transcribing" badge stays, because the people in the call must still be told
// that transcription is running.
import { Component } from "react";
import { TranscribingBadge } from "./TranscriptionOverlay.jsx";
import "./translation.css";

export default class TranscriptionBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.warn("[transcription] part of the screen failed:", error?.name); // the name only: never any transcript text
  }

  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.phase !== "running" && this.props.phase !== "unavailable") return null;
    return (
      <div className="hc-tr__top">
        <TranscribingBadge />
      </div>
    );
  }
}
