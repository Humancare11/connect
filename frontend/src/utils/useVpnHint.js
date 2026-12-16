import { useEffect, useState } from "react";

// The server sends "vpn-hint" once to the one person whose connection looks like a VPN or
// proxy (only when CALL_REPORT_V3 is on). Returns [hint, dismiss].
export function useVpnHint(socket) {
  const [hint, setHint] = useState("");
  useEffect(() => {
    if (!socket) return undefined;
    const onHint = (payload) => setHint(String(payload?.hint || "hosting"));
    socket.on("vpn-hint", onHint);
    return () => socket.off("vpn-hint", onHint);
  }, [socket]);
  return [hint, () => setHint("")];
}
