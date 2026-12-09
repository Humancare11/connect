// Sends white label webhooks that are due: retries after a failed attempt (1m, 5m, 30m, 2h, 12h) and any send that
// stopped half way (server restart). See services/whiteLabel/webhookService.js.
const { runDue } = require("../services/whiteLabel/webhookService");

let isRunning = false;

async function runWhiteLabelWebhooks() {
  if (isRunning) return 0;
  isRunning = true;
  try {
    let total = 0;
    // A few batches per tick, so a backlog drains without one tick running for long.
    for (let i = 0; i < 5; i += 1) {
      const sent = await runDue();
      total += sent;
      if (!sent) break;
    }
    return total;
  } finally {
    isRunning = false;
  }
}

function scheduleWhiteLabelWebhooks() {
  const intervalMs = Number(process.env.WHITE_LABEL_WEBHOOK_INTERVAL_MS) || 60 * 1000;
  setInterval(() => {
    runWhiteLabelWebhooks().catch((err) => console.error("[whiteLabel] webhook job error:", err?.name || "Error"));
  }, intervalMs).unref();
}

module.exports = { runWhiteLabelWebhooks, scheduleWhiteLabelWebhooks };
