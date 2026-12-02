import { useSyncExternalStore } from "react";

// Shows the seconds of a call clock (see callClock.js). It is the only component that renders when the clock ticks.
export default function CallTimer({ clock, format }) {
  const seconds = useSyncExternalStore(clock.subscribe, clock.getSeconds);
  return <span>{format(seconds)}</span>;
}
