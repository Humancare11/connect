// Uploads recording pieces one at a time, in order, and keeps them while the network is down.
//
// The call always comes first: a piece that cannot be sent waits in memory and is retried with growing pauses, so a
// weak connection spends its bandwidth on the call, not on the recording. If the server refuses a piece outright
// (the part was closed, the doctor no longer holds the seat, recording was switched off), or too much is waiting,
// the uploader gives up and tells its owner, which stops recording. It never throws into the call.

const DEFAULT_RETRY_DELAYS_MS = [1000, 2000, 5000, 10000, 20000, 30000];
const DEFAULT_MAX_QUEUE_BYTES = 60 * 1024 * 1024;

// A refusal that retrying cannot fix. Anything else (no response, 5xx, 429) is retried.
export function isFatalUploadError(err) {
  const status = err?.response?.status ?? err?.status;
  return status === 400 || status === 401 || status === 403 || status === 404 || status === 409 || status === 413;
}

export function createChunkUploader({
  send,
  onFatal = () => {},
  maxQueueBytes = DEFAULT_MAX_QUEUE_BYTES,
  retryDelaysMs = DEFAULT_RETRY_DELAYS_MS,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
} = {}) {
  const queue = [];
  let queuedBytes = 0;
  let running = false;
  let dead = false;
  let idleWaiters = [];

  const settleIdle = () => {
    const waiters = idleWaiters;
    idleWaiters = [];
    waiters.forEach((resolve) => resolve());
  };

  const fail = (reason) => {
    if (dead) return;
    dead = true;
    queue.length = 0;
    queuedBytes = 0;
    settleIdle();
    onFatal(reason);
  };

  async function pump() {
    if (running) return;
    running = true;
    try {
      while (queue.length && !dead) {
        const item = queue[0];
        let attempt = 0;
        for (;;) {
          if (dead) return;
          try {
            await send(item.seq, item.blob);
            break;
          } catch (err) {
            if (isFatalUploadError(err)) {
              fail({ code: "refused", status: err?.response?.status ?? err?.status });
              return;
            }
            const delay = retryDelaysMs[Math.min(attempt, retryDelaysMs.length - 1)];
            attempt += 1;
            await sleep(delay);
          }
        }
        queue.shift();
        queuedBytes -= item.size;
      }
    } finally {
      running = false;
      if (!queue.length) settleIdle();
    }
  }

  return {
    // false when the piece was not taken (uploader stopped, or too much is waiting).
    enqueue(seq, blob) {
      if (dead) return false;
      const size = Number(blob?.size) || 0;
      if (queuedBytes + size > maxQueueBytes) {
        fail({ code: "buffer_full" });
        return false;
      }
      queue.push({ seq, blob, size });
      queuedBytes += size;
      pump();
      return true;
    },
    // Resolves once everything queued is sent, or after `timeoutMs`, whichever is first. Never rejects.
    flush(timeoutMs = 15000) {
      if (dead || (!queue.length && !running)) return Promise.resolve();
      return new Promise((resolve) => {
        const timer = setTimeout(resolve, timeoutMs);
        idleWaiters.push(() => {
          clearTimeout(timer);
          resolve();
        });
      });
    },
    stop() {
      dead = true;
      queue.length = 0;
      queuedBytes = 0;
      settleIdle();
    },
    get pendingBytes() {
      return queuedBytes;
    },
    get stopped() {
      return dead;
    },
  };
}
