// Node only, no browser: the real Speech SDK streaming 20 s of silence to the fake speech service, either with working timers or with
// a timer worker that never answers (what the page CSP did to the SDK in the browser). Prints JSON: seconds of audio the service got.
//   node tests/e2e/speechSdkCsp/sdkAudioFlow.node.mjs ok|stalled
import { createRequire } from "node:module";
import { startFakeSpeechService } from "./fakeSpeechService.mjs";

const mode = process.argv[2] === "stalled" ? "stalled" : "ok";
if (mode === "stalled") {
  // The browser creates the blocked worker without an error; it just never runs. Same here.
  globalThis.Worker = class { addEventListener() {} postMessage() {} terminate() {} };
}
const require = createRequire(import.meta.url);
const sdk = require("microsoft-cognitiveservices-speech-sdk");

const service = await startFakeSpeechService();
const config = sdk.SpeechConfig.fromEndpoint(new URL(`ws://127.0.0.1:${service.port}/speech`), "test-key");
config.speechRecognitionLanguage = "en-US";
const push = sdk.AudioInputStream.createPushStream();
for (let i = 0; i < 200; i += 1) push.write(new ArrayBuffer(3200)); // 20 s of 16 kHz 16-bit mono silence
const recognizer = new sdk.SpeechRecognizer(config, sdk.AudioConfig.fromStreamInput(push));
recognizer.startContinuousRecognitionAsync(() => {}, () => {});
await new Promise((resolve) => setTimeout(resolve, 4000));
const audioSeconds = service.stats.audioBytes / 32000;
recognizer.close();
await service.close();
process.stdout.write(JSON.stringify({ mode, connections: service.stats.connections, audioSeconds }) + "\n");
process.exit(0);
