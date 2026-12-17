// Finishes consultation recordings in the background: closes parts whose browser went away, hands back assemblies
// interrupted by a restart, and joins finished parts into one playable file each (services/consultationRecording).
// Runs even while recording is switched off, so parts recorded before the switch still become files.
const service = require("../services/consultationRecording/recordingService");

let running = false;

async function runConsultationRecordingJob({ now = Date.now() } = {}) {
  if (running) return { skipped: true };
  running = true;
  try {
    const closed = await service.closeIdleSegments({ now });
    const released = await service.releaseStuckAssemblies({ now });
    const assembled = await service.assemblePending({ limit: 10 });
    const did = closed + released + (assembled.ready || 0) + (assembled.empty || 0) + (assembled.failed || 0) + (assembled.retry || 0);
    if (did > 0) {
      console.log(`[recording] closed=${closed} released=${released} ready=${assembled.ready || 0} empty=${assembled.empty || 0} retry=${assembled.retry || 0} failed=${assembled.failed || 0}`);
    }
    return { closed, released, ...assembled };
  } finally {
    running = false;
  }
}

function scheduleConsultationRecordingJob() {
  const intervalMs = Number(process.env.CONSULTATION_RECORDING_JOB_INTERVAL_MS) || 2 * 60 * 1000;
  setInterval(() => {
    runConsultationRecordingJob().catch((err) => console.error("[recording] job error:", err?.message || err));
  }, intervalMs).unref();
}

module.exports = { runConsultationRecordingJob, scheduleConsultationRecordingJob };
