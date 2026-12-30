import { createContext, useContext } from 'react';

// { enabled, video, alerts, old }: the switches, and the old page of this address
export const SwitchContext = createContext({ enabled: false, old: null });
export const useSwitches = () => useContext(SwitchContext);
