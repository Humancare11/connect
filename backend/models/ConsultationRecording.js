const mongoose = require("mongoose");

// The audio and video recording of one consultation call: an appointment / category-consultation call
// (kind "appointment", refId = the booking's _id) or a PIN direct call (kind "direct", refId = the roomId).
//
// The doctor's browser records the call and uploads it in small pieces while the call runs
// (services/consultationRecording). Every time the recorder starts again (a refresh, a reconnect after a long drop,
// another tab) it opens a new segment, so one call can have several files: part 1, part 2, ...
//
// Deliberately its own collection: DirectVideoRoom documents are removed by a TTL index 30 days after the link
// expires, and a recording must outlive that. Recordings are removed only by the "callRecordings" retention policy.
const segmentSchema = new mongoose.Schema(
  {
    no: { type: Number, required: true }, // 1, 2, 3 ... in the order the recorder started
    mimeType: { type: String, required: true }, // video/webm or video/mp4
    ext: { type: String, required: true }, // webm or mp4
    // recording -> pending_assembly (doctor finished, or no piece for a while) -> assembling -> ready
    // ("empty" when not one piece arrived, "failed" after the last assembly attempt failed)
    status: {
      type: String,
      enum: ["recording", "pending_assembly", "assembling", "ready", "empty", "failed"],
      default: "recording",
    },
    startedAt: { type: Date, default: Date.now },
    lastChunkAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    endReason: { type: String, default: "" }, // finished | idle
    // Sequence numbers of the pieces stored in S3 (0, 1, 2 ...). Joined in this order into one file.
    receivedSeqs: { type: [Number], default: [] },
    assemblyAttempts: { type: Number, default: 0 },
    assemblyStartedAt: { type: Date, default: null },
    finalKey: { type: String, default: "" },
    finalBytes: { type: Number, default: 0 },
    error: { type: String, default: "" },
  },
  { _id: false },
);

const consultationRecordingSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["appointment", "direct"], required: true },
    refId: { type: String, required: true },
    // appointment | category_consultation for kind "appointment"; "" for direct calls.
    bookingKind: { type: String, default: "" },
    doctorId: { type: String, default: "" }, // Doctor _id for appointment calls; "" for direct calls
    segmentCounter: { type: Number, default: 0 },
    segments: { type: [segmentSchema], default: [] },
    // Who opened or downloaded a part, newest last, capped at 100 (recordActivity() is a no-op in this app).
    views: {
      type: [
        new mongoose.Schema(
          { at: { type: Date, default: Date.now }, by: String, segmentNo: Number, download: Boolean },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  { timestamps: true },
);

consultationRecordingSchema.index({ kind: 1, refId: 1 }, { unique: true });
consultationRecordingSchema.index({ "segments.status": 1 });
consultationRecordingSchema.index({ createdAt: 1 });

module.exports = mongoose.model("ConsultationRecording", consultationRecordingSchema);
