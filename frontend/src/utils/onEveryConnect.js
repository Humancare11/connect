// Runs `register` now (if connected) and again after every (re)connect. A new
// connection is a new socket on the server: it is in no rooms until the page asks
// again. Returns a function that stops it.
export function onEveryConnect(socket, register) {
  socket.on("connect", register);
  if (socket.connected) register();
  return () => socket.off("connect", register);
}
