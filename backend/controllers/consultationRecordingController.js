// HTTP layer for consultation recordings: reads the request, checks who is asking (services/consultationRecording/
// access.js), calls the service, and shapes the response. See routes/consultationRecordings.js for the paths.
const access = require("../services/consultationRecording/access");
const service = require("../services/consultationRecording/recordingService");
const { readConfig } = require("../services/consultationRecording/config");

function sendError(res, err, fallback) {
  if (err instanceof service.RecordingError) {
    return res.status(err.statusCode).json({ msg: err.message, code: err.code });
  }
  console.error(`[recording] ${fallback}:`, err?.message || err);
  return res.status(500).json({ msg: "Recording is unavailable right now.", code: "server_error" });
}

// The caller of each doctor-side route, by kind. `starting` is true only for opening a new part.
function resolveCaller(kind, req, starting) {
  if (kind === "appointment") {
    return access.appointmentDoctor({ userId: req.user?.id, appointmentId: req.params.refId, starting });
  }
  return access.directDoctor({
    roomId: req.params.refId,
    sessionToken: req.get("x-direct-session") || "",
    starting,
  });
}

// Public: whether recording (and its notice) is on. The patient's call page uses it to show the notice.
const getSettings = (_req, res) => {
  const { enabled, notice } = readConfig();
  res.json({ enabled, notice: enabled && notice });
};

const startSegment = (kind) => async (req, res) => {
  const { enabled, notice } = readConfig();
  if (!enabled) return res.json({ enabled: false });
  try {
    const caller = await resolveCaller(kind, req, true);
    const { segmentNo } = await service.startSegment({ ...caller, mimeType: req.body?.mimeType });
    return res.status(201).json({ enabled: true, notice: notice, segmentNo });
  } catch (err) {
    return sendError(res, err, "start failed");
  }
};

const uploadChunk = (kind) => async (req, res) => {
  try {
    const caller = await resolveCaller(kind, req, false);
    await service.appendChunk({
      kind: caller.kind,
      refId: caller.refId,
      segmentNo: req.params.segmentNo,
      seq: req.params.seq,
      body: req.body,
    });
    return res.json({ ok: true });
  } catch (err) {
    return sendError(res, err, "upload failed");
  }
};

const finishSegment = (kind) => async (req, res) => {
  try {
    const caller = await resolveCaller(kind, req, false);
    const result = await service.finishSegment({ kind: caller.kind, refId: caller.refId, segmentNo: req.params.segmentNo });
    return res.json(result);
  } catch (err) {
    return sendError(res, err, "finish failed");
  }
};

// ---- Admin ----

function adminRef(kind, refId) {
  if (kind === "appointment") access.assertAppointmentId(refId);
  else access.assertRoomId(refId);
}

const adminList = (kind) => async (req, res) => {
  try {
    adminRef(kind, req.params.refId);
    const result = await service.listRecording({ kind, refId: req.params.refId });
    return res.json(result);
  } catch (err) {
    return sendError(res, err, "list failed");
  }
};

const adminLink = (kind) => async (req, res) => {
  try {
    adminRef(kind, req.params.refId);
    const link = await service.segmentLink({
      kind,
      refId: req.params.refId,
      segmentNo: req.params.segmentNo,
      download: req.query.download === "1",
      viewedBy: req.user?.id || "",
    });
    return res.json(link);
  } catch (err) {
    return sendError(res, err, "link failed");
  }
};

module.exports = { getSettings, startSegment, uploadChunk, finishSegment, adminList, adminLink };
