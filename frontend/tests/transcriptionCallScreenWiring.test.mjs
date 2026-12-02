// How the live transcript is wired into the appointment call screen (VideoCall.jsx). Static checks on the source: the call screen is a
// 6600-line file that cannot be rendered in a test, so these guard the rules that matter:
//   • flag off = nothing: no request, no UI, no engine (everything hangs off `tr.active`)
//   • the engine is fed by the real events: connected call, mute, new local stream, peer joined, socket reconnected
//   • the integration stays small and isolated
// Run: node --test tests/transcriptionCallScreenWiring.test.mjs (from frontend/)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = fs.readFileSync(path.join(ROOT, "src/pages/VideoCall.jsx"), "utf8").replace(/\r\n/g, "\n");
const direct = fs.readFileSync(path.join(ROOT, "src/pages/DirectVideoCall.jsx"), "utf8");
const parts = fs.readFileSync(path.join(ROOT, "src/features/translation/CallScreenParts.jsx"), "utf8").replace(/\r\n/g, "\n");
const count = (re) => (src.match(re) || []).length;

test("the config is loaded through the flag module only (no request when the build flag is off)", () => {
  assert.equal(count(/loadTranscriptionConfig\(/g), 1);
  assert.doesNotMatch(src, /\/api\/transcription\/config/);
  assert.match(src, /setTrConfig\(c\.active \? c : null\)/);
  assert.match(src, /active: Boolean\(trConfig\)/);
});

test("every piece of transcript UI is behind tr.active", () => {
  for (const component of ["<TranscriptionLayer", "<TranscriptionPanels", "<TranscriptButtons"]) {
    const at = src.indexOf(component);
    assert.ok(at > 0, component);
    const before = src.slice(Math.max(0, at - 120), at);
    assert.match(before, /tr\.active/, `${component} must be guarded by tr.active`);
  }
  assert.match(src, /const transcriptBtns = tr\.active \? <TranscriptButtons/);
  // the page itself no longer shows any of the pieces directly
  for (const component of ["<TranscriptionOverlay", "<LanguagePanel", "<TranscriptPanel", "<LanguageButton", "<TranscriptButton "]) assert.equal(src.includes(component), false, component);
  // and each button exists once, in the small component
  assert.equal((parts.match(/<LanguageButton/g) || []).length, 1);
  assert.equal((parts.match(/<TranscriptButton/g) || []).length, 1);
});

test("the call page does not subscribe to the transcript state: only the small components do, so a caption does not render the whole page", () => {
  assert.match(src, /useTranscriptionEngine\(/);
  assert.doesNotMatch(src, /useTranscription\(/);
  assert.doesNotMatch(src, /\btr\.state\b/, "the page never reads the engine's state");
  assert.equal((parts.match(/useTranscriptionState\(handle\)/g) || []).length, 3, "buttons, overlay layer and panels each read it themselves");
});

test("every piece of transcript UI has its own error boundary, so it cannot take the call screen down", () => {
  for (const component of ["TranscriptionOverlay", "LanguagePanel", "TranscriptPanel"]) {
    assert.match(parts, new RegExp(`<TranscriptionBoundary[^\\n]*>\\n\\s+<${component}\\b`), component);
  }
  assert.match(parts, /<TranscriptionBoundary phase=\{state\.phase\}>\n\s+<TranscriptionOverlay/, "the overlay keeps the Transcribing badge");
});

test("desktop bar gets the buttons, phones get them in the More drawer (and not twice)", () => {
  assert.equal(count(/\{!mobileControls && transcriptBtns\}/g), 1);
  assert.match(src, /\{notesBtn\}\n\s+\{transcriptBtns\}\n\s+<\/CallMoreMenu>/);
});

test("the engine is started when the call is connected, and fed mute, new mic, peer joined and socket reconnect", () => {
  assert.match(src, /if \(tr\.active && inCall\) trActionsRef\.current\.start\(\)/);
  assert.match(src, /trActionsRef\.current\.setMuted\(isMuted\)/);
  assert.match(src, /localStreamRef\.current = stream;\n\s+if \(pipVideoRef\.current\) pipVideoRef\.current\.srcObject = stream;\n\s+trActionsRef\.current\.swapMicStream\(stream\)/);
  // The call's own recovery runs first, so it still happens if anything in the transcript code throws.
  assert.match(src, /const handlePeerJoined = \(payload = \{\}\) => \{\n\s+restartBackoffRef\.current\.reset\(\);\n\s+flushCallEvents\(\);[\s\S]{0,200}?trActionsRef\.current\.onPeerJoined\(\)/);
  assert.match(src, /const handleSocketReconnect = \(\) => \{\n\s+if \(!mounted\) return;\n\s+restartBackoffRef\.current\.reset\(\);\n\s+trActionsRef\.current\.onSocketReconnected\(\)/);
});

test("the engine's requests carry the caller's login role (doctor or patient), not the ambient one", () => {
  assert.match(src, /const trAuthRole = isDoctor \? "doctor" : "user"/);
  assert.match(src, /api\.get\(url, \{ \.\.\.options, authRole: trAuthRole \}\)/);
  assert.match(src, /api\.post\(url, body, \{ \.\.\.options, authRole: trAuthRole \}\)/);
});

test("the integration stays small: the whole feature is the 6 imports plus a few short blocks", () => {
  const lines = src.split("\n");
  const mine = lines.filter((l) => /\btr[A-Z]\w*|\btr\.|Transcri|LanguagePanel|LanguageButton|swapMicStream|onPeerJoined|onSocketReconnected|setMuted/.test(l));
  assert.ok(mine.length < 90, `feature lines in VideoCall.jsx: ${mine.length}`);
});

test("the call screen never logs transcript or caption text", () => {
  const near = src.split("\n").filter((l) => /(console|logger)\./.test(l) && /(caption|transcript|subtitle)/i.test(l) && /tr\.|state\.transcript|subtitle/.test(l));
  assert.deepEqual(near, []);
});

test("the direct-booking call screen is untouched (a later step)", () => {
  assert.doesNotMatch(direct, /features\/translation/);
});

test("VideoCall passes the CURRENT user's own profile country to the engine (patient or doctor), as a code, and nothing else about it", () => {
  assert.match(src, /import \{ profileCountryCode \} from "\.\.\/features\/translation\/candidates"/);
  assert.match(src, /profileCountry: profileCountryCode\(isDoctor \? doctor\?\.country : user\?\.country\)/);
  assert.equal(count(/profileCountry:/g), 1);
});

test("the transcript engine is stopped when the call is torn down and when the call is completed, not only when the page goes away", () => {
  const cleanup = src.slice(src.indexOf("const performCleanup = useCallback"), src.indexOf("const performCleanup = useCallback") + 1500);
  assert.match(cleanup, /trActionsRef\.current\.stop\(\)/, "performCleanup (leave, room denied, duplicate session, cancelled) stops it");
  const completed = src.slice(src.indexOf('["complete", "completed"].includes(status) && !isDoctor'), src.indexOf('["complete", "completed"].includes(status) && !isDoctor') + 300);
  assert.match(completed, /trActionsRef\.current\.stop\(\)/, "the patient's 'completed' screen stops it");
  assert.ok(src.indexOf("const trActionsRef") < src.indexOf("const performCleanup = useCallback"), "the ref exists before performCleanup uses it");
});
