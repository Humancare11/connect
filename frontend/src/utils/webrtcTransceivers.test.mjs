import test from "node:test";
import assert from "node:assert/strict";
import { ensureLocalTracksSentInAnswer } from "./webrtcTransceivers.js";

const track = (kind) => ({ kind, readyState: "live" });
const section = ({ mid, kind, direction, sending = null }) => {
  const t = {
    mid,
    direction,
    currentDirection: null,
    receiver: { track: { kind } },
    sender: { track: sending, replaceTrack: async (next) => void (t.sender.track = next) },
  };
  return t;
};
const run = (transceivers, tracks) =>
  ensureLocalTracksSentInAnswer({ getTransceivers: () => transceivers }, { getTracks: () => tracks });

test("a camera held by a placeholder moves to the section the offer asks for", async () => {
  const cam = track("video");
  const placeholder = section({ mid: null, kind: "video", direction: "sendrecv", sending: cam });
  const offered = section({ mid: "1", kind: "video", direction: "recvonly" });
  await run([placeholder, offered], [cam]);
  assert.equal(offered.sender.track, cam);
  assert.equal(offered.direction, "sendrecv");
  assert.equal(placeholder.sender.track, null);
});

test("a camera already sent on a negotiated section is not attached twice", async () => {
  const cam = track("video");
  const sending = section({ mid: "1", kind: "video", direction: "sendrecv", sending: cam });
  const other = section({ mid: "2", kind: "video", direction: "recvonly" });
  await run([sending, other], [cam]);
  assert.equal(sending.sender.track, cam);
  assert.equal(other.sender.track, null);
  assert.equal(other.direction, "recvonly");
});

test("an unused placeholder is made inactive and the offered section answers send + receive", async () => {
  const mic = track("audio");
  const placeholder = section({ mid: null, kind: "video", direction: "sendrecv" });
  placeholder.stop = () => assert.fail("stop() makes browsers renegotiate for ever");
  const offered = section({ mid: "1", kind: "video", direction: "recvonly" });
  await run([section({ mid: "0", kind: "audio", direction: "sendrecv", sending: mic }), placeholder, offered], [mic]);
  assert.equal(placeholder.direction, "inactive");
  assert.equal(offered.direction, "sendrecv");
});

test("a placeholder that is the only section of its kind is kept", async () => {
  const placeholder = section({ mid: null, kind: "video", direction: "sendrecv" });
  await run([placeholder], []);
  assert.equal(placeholder.direction, "sendrecv");
});
