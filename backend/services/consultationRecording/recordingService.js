// Business rules for consultation recordings. Callers (the controller and the job) decide WHO may act; this file
// only stores, joins, lists and deletes. Every failure here is about the recording, never the call: the browser
// side treats any error as "stop recording" and the call carries on.
const ConsultationRecording = require("../../models/ConsultationRecording");
const storage = require("./storage");
const {
  CHUNK_MAX_BYTES,
  MAX_SEQ,
  IDLE_MS,
  ASSEMBLY_STUCK_MS,
  MAX_ASSEMBLY_ATTEMPTS,
  ALLOWED_TYPES,
} = require("./config");

class RecordingError extends Error {
  constructor(message, statusCode = 400, code = "invalid") {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

// "video/webm;codecs=vp8,opus" -> { mimeType: "video/webm", ext: "webm" }
function normalizeMimeType(raw) {
  const base = String(raw || "").split(";")[0].trim().toLowerCase();
  const ext = ALLOWED_TYPES[base];
  if (!ext) throw new RecordingError("Unsupported recording format.", 400, "bad_format");
  return { mimeType: base, ext };
}

function parseSeq(raw) {
  const seq = Number(raw);
  if (!Number.isInteger(seq) || seq < 0 || seq > MAX_SEQ) throw new RecordingError("Invalid piece number.");
  return seq;
}

function parseSegmentNo(raw) {
  const no = Number(raw);
  if (!Number.isInteger(no) || no < 1 || no > 10000) throw new RecordingError("Invalid recording part.");
  return no;
}

// Opens a new segment and returns its number. The counter is incremented atomically, so two tabs starting at the
// same moment still get different numbers.
async function startSegment({ kind, refId, bookingKind = "", doctorId = "", mimeType }) {
  const type = normalizeMimeType(mimeType);
  const bump = () =>
    ConsultationRecording.findOneAndUpdate(
      { kind, refId },
      { $inc: { segmentCounter: 1 }, $setOnInsert: { bookingKind, doctorId } },
      { upsert: true, returnDocument: "after" },
    );
  let doc;
  try {
    doc = await bump();
  } catch (err) {
    // Two first starts at the same moment: one insert wins the unique index, the other simply runs again.
    if (err?.code !== 11000) throw err;
    doc = await bump();
  }
  const no = doc.segmentCounter;
  await ConsultationRecording.updateOne(
    { _id: doc._id },
    { $push: { segments: { no, mimeType: type.mimeType, ext: type.ext, status: "recording", startedAt: new Date() } } },
  );
  return { recordingId: String(doc._id), segmentNo: no };
}

async function appendChunk({ kind, refId, segmentNo, seq, body }) {
  const no = parseSegmentNo(segmentNo);
  const n = parseSeq(seq);
  if (!Buffer.isBuffer(body) || body.length === 0) throw new RecordingError("Empty recording piece.");
  if (body.length > CHUNK_MAX_BYTES) throw new RecordingError("Recording piece is too large.", 413, "too_large");

  const doc = await ConsultationRecording.findOne(
    { kind, refId, segments: { $elemMatch: { no, status: "recording" } } },
    { _id: 1 },
  ).lean();
  if (!doc) throw new RecordingError("This recording part is closed.", 409, "segment_closed");

  // Uploading the same piece twice (a retry after a lost response) just writes the same object again.
  await storage.putChunk(storage.chunkKey(kind, refId, no, n), body);
  await ConsultationRecording.updateOne(
    { _id: doc._id, "segments.no": no },
    { $addToSet: { "segments.$.receivedSeqs": n }, $set: { "segments.$.lastChunkAt": new Date() } },
  );
  return { ok: true };
}

// The doctor's browser says this part is over. Assembly runs in the background; the response does not wait for it.
async function finishSegment({ kind, refId, segmentNo }) {
  const no = parseSegmentNo(segmentNo);
  const res = await ConsultationRecording.updateOne(
    { kind, refId, segments: { $elemMatch: { no, status: "recording" } } },
    { $set: { "segments.$.status": "pending_assembly", "segments.$.endedAt": new Date(), "segments.$.endReason": "finished" } },
  );
  if (res.modifiedCount) {
    setImmediate(() => {
      assemblePending({ limit: 5 }).catch((err) => console.error("[recording] assembly after finish failed:", err?.message));
    });
  }
  return { ok: true, closed: res.modifiedCount > 0 };
}

// A segment whose browser went away (closed tab, crash, lost network) never says "finished". After IDLE_MS with no
// new piece it is closed here, so what did arrive is still joined into a playable file.
async function closeIdleSegments({ now = Date.now() } = {}) {
  const cutoff = new Date(now - IDLE_MS);
  const docs = await ConsultationRecording.find({ "segments.status": "recording" }).select("segments").lean();
  let closed = 0;
  for (const doc of docs) {
    for (const seg of doc.segments) {
      if (seg.status !== "recording") continue;
      const last = seg.lastChunkAt || seg.startedAt;
      if (last && new Date(last) < cutoff) {
        const res = await ConsultationRecording.updateOne(
          { _id: doc._id, segments: { $elemMatch: { no: seg.no, status: "recording" } } },
          { $set: { "segments.$.status": "pending_assembly", "segments.$.endedAt": last, "segments.$.endReason": "idle" } },
        );
        closed += res.modifiedCount;
      }
    }
  }
  return closed;
}

// An assembly interrupted by a server restart stays "assembling" forever unless it is handed back here.
async function releaseStuckAssemblies({ now = Date.now() } = {}) {
  const cutoff = new Date(now - ASSEMBLY_STUCK_MS);
  const docs = await ConsultationRecording.find({ "segments.status": "assembling" }).select("segments").lean();
  let released = 0;
  for (const doc of docs) {
    for (const seg of doc.segments) {
      if (seg.status === "assembling" && seg.assemblyStartedAt && new Date(seg.assemblyStartedAt) < cutoff) {
        const res = await ConsultationRecording.updateOne(
          { _id: doc._id, segments: { $elemMatch: { no: seg.no, status: "assembling" } } },
          { $set: { "segments.$.status": "pending_assembly" } },
        );
        released += res.modifiedCount;
      }
    }
  }
  return released;
}

async function assembleOne(doc, seg) {
  // Claim it, so a second server process or a second run never joins the same part at the same time.
  const claimed = await ConsultationRecording.updateOne(
    { _id: doc._id, segments: { $elemMatch: { no: seg.no, status: "pending_assembly" } } },
    { $set: { "segments.$.status": "assembling", "segments.$.assemblyStartedAt": new Date() }, $inc: { "segments.$.assemblyAttempts": 1 } },
  );
  if (!claimed.modifiedCount) return "skipped";

  const seqs = [...new Set(seg.receivedSeqs || [])].sort((a, b) => a - b);
  const chunkKeys = seqs.map((n) => storage.chunkKey(doc.kind, doc.refId, seg.no, n));
  if (!chunkKeys.length) {
    await ConsultationRecording.updateOne(
      { _id: doc._id, "segments.no": seg.no },
      { $set: { "segments.$.status": "empty" } },
    );
    return "empty";
  }

  const target = storage.finalKey(doc.kind, doc.refId, seg.no, seg.ext);
  try {
    const bytes = await storage.joinChunks(chunkKeys, target, seg.mimeType);
    await ConsultationRecording.updateOne(
      { _id: doc._id, "segments.no": seg.no },
      { $set: { "segments.$.status": "ready", "segments.$.finalKey": target, "segments.$.finalBytes": bytes, "segments.$.error": "" } },
    );
    // The pieces are only removed once the joined file is safely stored.
    await storage.deleteKeys(chunkKeys).catch((err) => console.error("[recording] could not delete pieces:", err?.message));
    return "ready";
  } catch (err) {
    const attempts = (seg.assemblyAttempts || 0) + 1;
    const giveUp = attempts >= MAX_ASSEMBLY_ATTEMPTS;
    await ConsultationRecording.updateOne(
      { _id: doc._id, "segments.no": seg.no },
      { $set: { "segments.$.status": giveUp ? "failed" : "pending_assembly", "segments.$.error": String(err?.message || err).slice(0, 300) } },
    );
    console.error(`[recording] assembly failed for ${doc.kind}/${doc.refId} part ${seg.no} (attempt ${attempts}):`, err?.message);
    return giveUp ? "failed" : "retry";
  }
}

let assembling = false;
async function assemblePending({ limit = 10 } = {}) {
  if (assembling) return { skipped: true };
  assembling = true;
  const result = { ready: 0, empty: 0, failed: 0, retry: 0 };
  try {
    const docs = await ConsultationRecording.find({ "segments.status": "pending_assembly" })
      .sort({ updatedAt: 1 })
      .limit(limit)
      .lean();
    for (const doc of docs) {
      for (const seg of doc.segments) {
        if (seg.status !== "pending_assembly") continue;
        const outcome = await assembleOne(doc, seg);
        if (result[outcome] !== undefined) result[outcome] += 1;
      }
    }
    return result;
  } finally {
    assembling = false;
  }
}

function serializeSegment(seg) {
  return {
    no: seg.no,
    status: seg.status,
    mimeType: seg.mimeType,
    startedAt: seg.startedAt,
    endedAt: seg.endedAt,
    endReason: seg.endReason,
    pieces: (seg.receivedSeqs || []).length,
    bytes: seg.finalBytes || 0,
  };
}

async function listRecording({ kind, refId }) {
  const doc = await ConsultationRecording.findOne({ kind, refId }).lean();
  if (!doc) return { kind, refId, segments: [] };
  return {
    kind,
    refId,
    createdAt: doc.createdAt,
    segments: [...doc.segments].sort((a, b) => a.no - b.no).map(serializeSegment),
  };
}

async function segmentLink({ kind, refId, segmentNo, download = false, viewedBy = "" }) {
  const no = parseSegmentNo(segmentNo);
  const doc = await ConsultationRecording.findOne({ kind, refId }).lean();
  const seg = doc?.segments.find((s) => s.no === no);
  if (!seg) throw new RecordingError("Recording not found.", 404, "not_found");
  if (seg.status !== "ready" || !seg.finalKey) throw new RecordingError("This recording is not ready yet.", 409, "not_ready");
  await ConsultationRecording.updateOne(
    { _id: doc._id },
    { $push: { views: { $each: [{ at: new Date(), by: String(viewedBy), segmentNo: no, download: Boolean(download) }], $slice: -100 } } },
  );
  return storage.playbackUrl(seg.finalKey, {
    mimeType: seg.mimeType,
    download,
    fileName: `consultation-${kind}-${refId}-part-${no}.${seg.ext}`,
  });
}

// Retention: removes recordings created before `cutoff`, files first, then the record. A storage failure leaves that
// record in place for the next run, so no file is ever left without a record pointing to it.
async function deleteRecordingsOlderThan(cutoff) {
  const docs = await ConsultationRecording.find({ createdAt: { $lt: cutoff } }).select("kind refId").lean();
  let deleted = 0;
  for (const doc of docs) {
    try {
      const keys = await storage.listKeys(storage.recordingPrefix(doc.kind, doc.refId));
      await storage.deleteKeys(keys);
      await ConsultationRecording.deleteOne({ _id: doc._id });
      deleted += 1;
    } catch (err) {
      console.error(`[recording] retention could not delete ${doc.kind}/${doc.refId}:`, err?.message);
    }
  }
  return deleted;
}

module.exports = {
  RecordingError,
  normalizeMimeType,
  startSegment,
  appendChunk,
  finishSegment,
  closeIdleSegments,
  releaseStuckAssemblies,
  assemblePending,
  listRecording,
  segmentLink,
  deleteRecordingsOlderThan,
};
