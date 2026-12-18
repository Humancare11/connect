import { useEffect, useState } from "react";
import { attachRestartNotice } from "./restartNotice";

// True from "server restarting" until the new connection is up.
export function useRestartNotice(socket, enabled) {
  const [restarting, setRestarting] = useState(false);
  useEffect(() => {
    if (!enabled) return undefined;
    return attachRestartNotice(socket, { onChange: setRestarting });
  }, [socket, enabled]);
  return restarting;
}
