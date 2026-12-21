// Opt-in for the live translation and transcript, per call. Wraps the engine (engine.js) with the consent rules; the call screen talks to
// this controller exactly as it would to an engine (subscribe, getState, the same actions) plus setConsent().
//
//   • Nothing is recorded, transcribed or sent to Azure until BOTH people have said yes: the engine does not exist before that (no
//     microphone pipeline, no speech SDK, no token, no upload).
//   • Each person is asked at the start of the call. Yes is saved on the booking first (the server's notice record: who, when, answer,
//     wording version); only then is it told to the other person.
//   • If either person says no, or turns it off during the call, the engine is stopped for both at once (what is already said is sent
//     first). Nobody can turn it on for the other person: a yes only counts together with the other person's own yes.
//   • The question is shown only once the other person's browser has answered the handshake (so an app that does not know consent, such
//     as the Android app, never leads to a question that cannot be answered: for them it stays off).
//   • A reload of the other person's page starts them at "not answered", so it stops here until they say yes again.
//
// Messages between the two browsers (socket event "tr-consent", relayed by the server): { appointmentId, answer: "yes" | "no" | "pending" }.
// state.consent = { status, note } where status is
//   "hidden"   nothing to show yet (the other side has not answered the handshake)
//   "ask"      show the question to this person
//   "waiting"  I said yes, waiting for the other person (or for my answer to be saved)
//   "on"       both said yes: the transcript is running
//   "off"      it is off (I said no, they said no, or one of us turned it off); this person may turn it on again
export const CONSENT_VERSION = "consent-v0-placeholder"; // the wording shown (a placeholder: the final text comes from our lawyer)

const SAVE_RETRY_DELAYS_MS = [800, 2000];

export function createConsentController({
  createEngine, // ({ createAudioContext }) => engine
  createAudioContext, // () => AudioContext
  socket,
  http,
  appointmentId,
  idleState, // the state shown while there is no engine (a copy of the "off" state)
  version = CONSENT_VERSION,
  defaultSpeakLang = "", // preselected in "Your language": only a language the profile states, else "" (the person must tap one)
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
  log = () => {}, // diagnostics: codes only, never text
} = {}) {
  const listeners = new Set();
  const offSocket = [];
  let started = false;
  let stopped = false;
  let mine = "none"; // none | pending | yes | no
  let peer = "unknown"; // unknown | yes | no
  let peerSeen = false;
  let offByPeer = false;
  let saving = false;
  let note = "";
  let inner = null;
  let unsubInner = null;
  let ctx = null;
  const settings = { readLang: "none", speakLang: "none", subtitlesEnabled: true, voiceEnabled: true, muted: false, callConnected: false };
  const timers = new Set();

  const wait = (ms) => new Promise((resolve) => { const id = setTimer(() => { timers.delete(id); resolve(); }, ms); timers.add(id); });

  function status() {
    if (!started || stopped) return "hidden";
    if (!peerSeen && mine !== "yes") return "hidden";
    if (offByPeer) return "off";
    if (mine === "no") return "off";
    if (peer === "no" && mine !== "yes") return "off";
    if (mine === "yes") return peer === "yes" && inner ? "on" : "waiting";
    return "ask"; // none / pending, the other side is there
  }

  let state = build();
  function build() {
    const base = inner ? inner.getState() : { ...idleState, ...settings, phase: "idle" };
    const s = status();
    return { ...base, consent: { status: s, note: s === "on" ? "" : note, saving, peerDeclined: peer === "no" && !offByPeer, speakDefault: defaultSpeakLang } };
  }
  function refresh() {
    state = build();
    listeners.forEach((fn) => { try { fn(); } catch { /* a listener must never break the call */ } });
  }

  const answerText = () => (mine === "yes" ? "yes" : mine === "no" ? "no" : "pending");
  function announce() {
    if (!started || stopped) return;
    try { socket.emit("tr-consent", { appointmentId, answer: answerText() }); } catch { /* the socket is down: it is announced again when the other person joins */ }
  }

  // Saves my answer on the booking (the proof). Resolves true when the server has it.
  async function saveAnswer(consent) {
    for (let attempt = 0; attempt <= SAVE_RETRY_DELAYS_MS.length; attempt += 1) {
      try {
        await http.post(`/api/appointments/${appointmentId}/transcript-notice`, { consent, version, clientShownAt: new Date().toISOString() });
        return true;
      } catch (error) {
        const status = error && error.response && error.response.status;
        log("[tr-diag] consent answer not saved", { attempt, status: typeof status === "number" ? status : 0 });
        if (stopped || attempt === SAVE_RETRY_DELAYS_MS.length || status === 403 || status === 404) return false;
        await wait(SAVE_RETRY_DELAYS_MS[attempt]);
      }
    }
    return false;
  }

  async function activate() {
    if (inner || stopped || !started) return;
    const engine = createEngine({ createAudioContext: () => { if (!ctx) ctx = createAudioContext(); return ctx; } });
    inner = engine;
    unsubInner = engine.subscribe(refresh);
    // what the person had chosen before (language, subtitles, mute...) goes into the fresh engine
    try {
      if (settings.speakLang !== "none" && settings.speakLang === settings.readLang) engine.setMyLanguage(settings.speakLang);
      else {
        if (settings.readLang !== "none") engine.setReadLanguage(settings.readLang);
        if (settings.speakLang !== "none") engine.setSpeakLanguage(settings.speakLang);
      }
      engine.setSubtitlesEnabled(settings.subtitlesEnabled);
      engine.setVoiceEnabled(settings.voiceEnabled);
      engine.setMuted(settings.muted);
      engine.setCallConnected(settings.callConnected);
    } catch { /* the call goes on */ }
    refresh();
    try {
      await engine.start();
    } catch {
      log("[tr-diag] the transcript could not start", {});
    }
    refresh();
  }

  async function deactivate() {
    if (!inner) return;
    const engine = inner;
    inner = null;
    if (unsubInner) unsubInner();
    unsubInner = null;
    ctx = null; // the engine closes it when it stops
    refresh();
    try { await engine.stop(); } catch { /* nothing left to do */ }
  }

  function maybeActivate() {
    if (mine === "yes" && peer === "yes" && !offByPeer) activate().catch(() => {});
  }

  function handlePeer(msg) {
    if (!msg || String(msg.appointmentId) !== String(appointmentId) || typeof msg.answer !== "string") return;
    if (!started || stopped) return;
    if (msg.answer !== "yes" && msg.answer !== "no" && msg.answer !== "pending") return;
    const firstContact = !peerSeen;
    peerSeen = true;
    if (msg.answer === "yes") {
      peer = "yes";
      offByPeer = false;
      if (mine === "no") mine = "pending"; // they want it on: ask me again
      note = "";
      maybeActivate();
    } else if (msg.answer === "no") {
      peer = "no";
      if (mine === "yes") {
        // my yes was for a transcript with them in it: it lapses, and they (or I) must ask again
        mine = "pending";
        offByPeer = true;
        note = "The other person turned off the translation and transcript.";
      }
      deactivate().catch(() => {});
    } else {
      peer = "unknown"; // they (re)started: they must say yes again
      deactivate().catch(() => {});
    }
    // they must learn where I stand: on first contact, and whenever they start over (but never answering "not answered" with "not answered": that would never end)
    if (msg.answer === "pending" ? firstContact || mine !== "pending" : firstContact) announce();
    refresh();
  }

  const api = {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    getState: () => state,

    // The call is connected: say where I stand and wait for the other side.
    async start() {
      if (started || stopped) return;
      started = true;
      mine = "pending";
      offSocket.push(
        (() => { socket.on("tr-consent", handlePeer); return () => socket.off("tr-consent", handlePeer); })(),
        (() => { const onJoined = () => announce(); socket.on("peer-joined", onJoined); return () => socket.off("peer-joined", onJoined); })(),
      );
      announce();
      refresh();
    },

    // answer: "yes" | "no". Called from a tap (the audio is unlocked inside it).
    async setConsent(answer) {
      if (!started || stopped) return;
      if (answer === "yes") {
        if (saving) return;
        // "Your language" is required: a yes needs a language, the preselected one (from the profile) or one the person tapped
        if (settings.speakLang === "none" && defaultSpeakLang) { settings.speakLang = defaultSpeakLang; settings.readLang = defaultSpeakLang; }
        if (settings.speakLang === "none") { note = "Choose your language first."; refresh(); return; }
        try { if (!ctx) ctx = createAudioContext(); if (ctx && ctx.resume) Promise.resolve(ctx.resume()).catch(() => {}); } catch { /* subtitles still work */ }
        saving = true; note = "";
        refresh();
        const saved = await saveAnswer("accepted");
        saving = false;
        if (stopped) return;
        if (!saved) {
          note = "Could not save your answer. Please try again.";
          refresh();
          return;
        }
        mine = "yes";
        offByPeer = false;
        announce();
        refresh();
        maybeActivate();
      } else {
        mine = "no";
        offByPeer = false;
        note = "";
        announce(); // told first: it stops for the other person at once
        refresh();
        await deactivate();
        saveAnswer("declined").catch(() => {}); // the record follows; the stop did not wait for it
      }
    },

    // the call ended
    async stop() {
      if (stopped) return;
      stopped = true;
      timers.forEach((id) => clearTimer(id));
      timers.clear();
      offSocket.forEach((off) => off());
      await deactivate();
      if (ctx && typeof ctx.close === "function") { try { Promise.resolve(ctx.close()).catch(() => {}); } catch { /* already closed */ } }
      ctx = null;
      state = build();
      listeners.forEach((fn) => { try { fn(); } catch { /* ignore */ } });
    },

    flushOnLeave: () => (inner ? inner.flushOnLeave() : Promise.resolve(null)),

    // ---- what the screen asks of an engine: remembered while there is none, passed on while there is one
    unlockAudio() {
      try { if (inner) inner.unlockAudio(); else { if (!ctx) ctx = createAudioContext(); if (ctx && ctx.resume) Promise.resolve(ctx.resume()).catch(() => {}); } } catch { /* no audio */ }
    },
    // "Your language": one choice for speaking and hearing
    setMyLanguage(code) { settings.speakLang = code; settings.readLang = code; note = ""; if (inner) inner.setMyLanguage(code); else refresh(); },
    setReadLanguage(code) { settings.readLang = code; if (inner) inner.setReadLanguage(code); else refresh(); },
    setSpeakLanguage(code) { settings.speakLang = code; if (inner) inner.setSpeakLanguage(code); else refresh(); },
    setSubtitlesEnabled(on) { settings.subtitlesEnabled = Boolean(on); if (inner) inner.setSubtitlesEnabled(on); else refresh(); },
    setVoiceEnabled(on) { settings.voiceEnabled = Boolean(on); if (inner) inner.setVoiceEnabled(on); else refresh(); },
    setMuted(on) { settings.muted = Boolean(on); if (inner) inner.setMuted(on); },
    setCallConnected(on) { settings.callConnected = Boolean(on); if (inner) inner.setCallConnected(on); },
    swapMicStream(stream) { if (inner) inner.swapMicStream(stream); },
    dismissHint() { if (inner) inner.dismissHint(); },
    onPeerJoined() { announce(); if (inner) inner.onPeerJoined(); },
    onSocketReconnected() { if (inner) inner.onSocketReconnected(); },
    onRoomJoined() { if (inner && inner.onRoomJoined) inner.onRoomJoined(); },
  };
  return api;
}
