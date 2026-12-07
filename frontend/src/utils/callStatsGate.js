// VITE_RTC_STATS_GATE, off unless set: a quality sample goes out only once the
// server has confirmed this socket is in the room. Before that it is refused as
// "not_in_room".
export const statsGateEnabled = (value) => /^(1|true|on|yes)$/i.test(String(value ?? "").trim());

export const canSendCallStats = ({ enabled, connected, gateOpen }) => Boolean(connected && (!enabled || gateOpen));
