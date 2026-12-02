// The real server with BACKGROUND_JOBS_ENABLED=false starts none of the background timers and says so once; by default it starts them.
// Run with: npm run test:integration
const test = require("node:test");
const assert = require("node:assert/strict");
const { startStack, sleep } = require("../helpers/signalingStack");

test("default: the jobs are started (the e-mail sync announces itself) and there is no 'disabled' line", async () => {
  const stack = await startStack();
  try {
    await sleep(500);
    const logs = stack.logs();
    assert.match(logs, /\[email-sync\] disabled/, "scheduleEmailSync ran");
    assert.doesNotMatch(logs, /background jobs are disabled/);
    assert.equal(await stack.alive(), true);
  } finally {
    await stack.stop();
  }
});

test("BACKGROUND_JOBS_ENABLED=false: one 'disabled' line, no job started, and the server itself works", async () => {
  const stack = await startStack({ env: { BACKGROUND_JOBS_ENABLED: "false" } });
  try {
    await sleep(500);
    const logs = stack.logs();
    assert.equal((logs.match(/background jobs are disabled/g) || []).length, 1, "exactly one line");
    assert.doesNotMatch(logs, /\[email-sync\]/, "scheduleEmailSync did not run");
    assert.equal(await stack.alive(), true, "the API is up");
    const socket = await stack.connect({ token: stack.tokens.doctor.accessToken });
    assert.equal(socket.connected, true, "sockets work");
    socket.close();
  } finally {
    await stack.stop();
  }
});
