// The call timer, kept OUT of the call screen. The screen used to hold the seconds as its own state, so it rendered again every
// second; now only <CallTimer> does. The count lives here and keeps counting while the timer is not shown.
export function createCallClock() {
  let seconds = 0;
  let timer = null;
  const listeners = new Set();
  return {
    start() {
      if (timer) return;
      timer = setInterval(() => {
        seconds += 1;
        listeners.forEach((listener) => listener());
      }, 1000);
    },
    stop() {
      clearInterval(timer);
      timer = null;
    },
    getSeconds: () => seconds,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
