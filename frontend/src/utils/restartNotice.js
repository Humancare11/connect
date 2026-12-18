// The server says it is about to restart: show that the call goes on (the media
// is between the two browsers), and reconnect quickly, with jitter so everyone
// does not arrive at once. VITE_RTC_RESTART_NOTICE, off unless set.

export const restartNoticeEnabled = (value) => /^(1|true|on|yes)$/i.test(String(value ?? "").trim());

export const RESTART_DELAY_MS = 500;
export const RESTART_DELAY_MAX_MS = 3000;
// If no new connection came by then, the usual notices take over again.
export const NOTICE_MAX_MS = 60_000;

// Returns a function that detaches and puts the reconnect delays back.
export function attachRestartNotice(socket, { onChange, setTimer = setTimeout, clearTimer = clearTimeout }) {
  const manager = socket.io;
  let usual = null;
  let timer = null;

  const finish = () => {
    if (!usual) return;
    clearTimer(timer);
    manager.reconnectionDelay(usual.delay);
    manager.reconnectionDelayMax(usual.max);
    usual = null;
    onChange(false);
  };
  const onRestarting = () => {
    usual ??= { delay: manager.reconnectionDelay(), max: manager.reconnectionDelayMax() };
    manager.reconnectionDelay(RESTART_DELAY_MS);
    manager.reconnectionDelayMax(RESTART_DELAY_MAX_MS);
    clearTimer(timer);
    timer = setTimer(finish, NOTICE_MAX_MS);
    onChange(true);
  };

  socket.on("server-restarting", onRestarting);
  socket.on("connect", finish);
  return () => {
    socket.off("server-restarting", onRestarting);
    socket.off("connect", finish);
    finish();
  };
}
