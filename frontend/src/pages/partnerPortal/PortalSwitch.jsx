import { useEffect, useState } from 'react';
import { portalApi } from '../../api/partnerPortalApi';
import { SwitchContext } from './switchContext.js';

// Asked once per page load. If the answer is late or fails, the old pages stay for this page load.
const WAIT = 2500;
const asked = {};
const ask = (side) => (asked[side] ??= portalApi[side].config(WAIT).then((c) => (c?.enabled === true ? c : { enabled: false }), () => ({ enabled: false })));

// Shows the new dashboard when it is switched on, and the old page in every other case.
export default function PortalSwitch({ side, old, children }) {
  const [config, setConfig] = useState(null);
  useEffect(() => {
    let on = true;
    const late = setTimeout(() => { asked[side] = Promise.resolve({ enabled: false }); setConfig((c) => c || { enabled: false }); }, WAIT);
    ask(side).then((c) => { if (on) { clearTimeout(late); setConfig((now) => now || c); } });
    return () => { on = false; clearTimeout(late); };
  }, [side]);
  if (!config) return null;
  return config.enabled ? <SwitchContext.Provider value={{ ...config, old }}>{children}</SwitchContext.Provider> : old;
}
