// The recorder's drawing clock. A separate file (not a blob: URL) because the site's Content-Security-Policy only
// lets workers load from our own origin.
let timer = null;

self.onmessage = (event) => {
  clearInterval(timer);
  timer = event.data === "stop" ? null : setInterval(() => self.postMessage(0), Number(event.data));
};
