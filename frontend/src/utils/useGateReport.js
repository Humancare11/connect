// Tells the server this person is waiting at the camera/mic gate, so that giving
// up there shows in the call report. The server forgets it when they join.
import { useEffect, useRef } from "react";
import socket from "../socket";

// held: the gate is showing. getPayload() -> { appointmentId, ... } or { roomId, guestId, ... }
export function useGateReport(held, getPayload) {
  const heldRef = useRef(false);
  const payloadRef = useRef(getPayload);
  // Declared first, so the effects below see this render's values.
  useEffect(() => {
    heldRef.current = held;
    payloadRef.current = getPayload;
  });

  useEffect(() => {
    if (!held) return undefined;
    const send = () => socket.emit("call-gate", { state: "held", ...payloadRef.current() });
    send(); // buffered until connected
    if (!socket.connected) socket.connect();
    const resend = () => send();
    socket.on("connect", resend);
    return () => socket.off("connect", resend);
  }, [held]);

  // Leaving the page while still held.
  useEffect(
    () => () => {
      if (heldRef.current) socket.emit("call-gate", { state: "left" });
    },
    [],
  );
}
