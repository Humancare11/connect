// Spoken alerts, the same as the web admin (frontend/src/pages/admin/livechat/voiceAlerts.js and visitorSound.js):
//
//   "New visitor"                  a new website visitor arrived
//   "New chat form submitted"      a visitor submitted the live chat contact form
//   "AI chat started"              a visitor's chat with the AI started
//   "Patient wants a live agent"   a chat entered the Queue
//
// Always on, as on the web: there is no switch. One phrase at a time with a small gap. The form, AI chat and live agent
// phrases are queued (at most 5 waiting); "New visitor" is dropped while anything is speaking or waiting, and plays at
// most once every 10 seconds. A live agent phrase replaces a "New visitor" that is still speaking. The same phrase for
// the same chat or visitor is not repeated within a minute.
import 'dart:async';

import 'package:flutter_tts/flutter_tts.dart';

const voiceVisitorMinGap = Duration(seconds: 10);
const voiceMaxSpeak = Duration(seconds: 6); // a safety net when the engine never reports the end
const voiceGap = Duration(milliseconds: 1200);
const voiceRepeat = Duration(minutes: 1);
const voiceMaxQueue = 5;
const voicePhrases = {
  'visitor': 'New visitor',
  'form': 'New chat form submitted',
  'ai': 'AI chat started',
  'queue': 'Patient wants a live agent',
};

/// Speaks [text]; calls [onEnd] when done. Returns false when speech is not available.
typedef Speak = bool Function(String text, {required bool interrupt, required void Function() onEnd});

class VoiceGate {
  VoiceGate({required this.speak, int Function()? now}) : _now = now ?? (() => DateTime.now().millisecondsSinceEpoch);

  final Speak speak;
  final int Function() _now;

  ({int id, String kind})? _current;
  int _seq = 0;
  int _lastEnd = -1 << 52;
  int _lastVisitorAt = -1 << 52;
  Timer? _pumpTimer;
  Timer? _safetyTimer;
  final List<String> _queue = [];
  final Map<String, int> _recent = {};

  String get speaking => _current?.kind ?? '';
  int get queued => _queue.length;

  void _finish(int id) {
    if (_current == null || _current!.id != id) return; // a replaced phrase reports its end late: ignore it
    _safetyTimer?.cancel();
    _current = null;
    _lastEnd = _now();
    _pump();
  }

  void _start(String kind, bool interrupt) {
    _safetyTimer?.cancel();
    final id = ++_seq;
    _current = (id: id, kind: kind);
    _safetyTimer = Timer(voiceMaxSpeak, () => _finish(id));
    var started = false;
    try {
      started = speak(voicePhrases[kind]!, interrupt: interrupt, onEnd: () => _finish(id));
    } catch (_) {
      started = false;
    }
    if (!started) _finish(id);
  }

  void _pump() {
    _pumpTimer?.cancel();
    _pumpTimer = null;
    if (_current != null || _queue.isEmpty) return;
    final wait = _lastEnd + voiceGap.inMilliseconds - _now();
    if (wait > 0) {
      _pumpTimer = Timer(Duration(milliseconds: wait), _pump);
      return;
    }
    _start(_queue.removeAt(0), false);
  }

  /// Returns "spoken", "queued" or "dropped", like the web.
  String request(String kind, [String key = '']) {
    if (!voicePhrases.containsKey(kind)) return 'dropped';
    final t = _now();
    _recent.removeWhere((_, at) => t - at > voiceRepeat.inMilliseconds);
    final repeatKey = '$kind:$key';
    if (key.isNotEmpty && _recent.containsKey(repeatKey)) return 'dropped';

    if (kind == 'visitor') {
      if (_current != null || _queue.isNotEmpty) return 'dropped'; // a visitor never waits and never interrupts
      if (t - _lastVisitorAt < voiceVisitorMinGap.inMilliseconds) return 'dropped';
      _lastVisitorAt = t;
      if (key.isNotEmpty) _recent[repeatKey] = t;
      _queue.add(kind);
      _pump();
      return _current != null ? 'spoken' : 'queued';
    }
    if (kind == 'queue' && _current?.kind == 'visitor') {
      if (key.isNotEmpty) _recent[repeatKey] = t;
      _start(kind, true); // replaces the "New visitor" that is still speaking
      return 'spoken';
    }
    if (_queue.length >= voiceMaxQueue) return 'dropped';
    if (key.isNotEmpty) _recent[repeatKey] = t;
    _queue.add(kind);
    _pump();
    return _current != null ? 'spoken' : 'queued';
  }

  void dispose() {
    _pumpTimer?.cancel();
    _safetyTimer?.cancel();
    _queue.clear();
  }
}

/// When a visitor counts as new, as on the web: not before the first visitor list of this connection, not someone
/// already in the list, not someone seen in the last 30 minutes, and at most once every 10 seconds.
class VisitorGate {
  VisitorGate({int Function()? now}) : _now = now ?? (() => DateTime.now().millisecondsSinceEpoch);

  static const minGap = Duration(seconds: 10);
  static const seenFor = Duration(minutes: 30);

  final int Function() _now;
  bool _primed = false;
  int _lastPlayedAt = -1 << 52;
  final Map<String, int> _seen = {};

  void _prune(int t) => _seen.removeWhere((_, at) => t - at > seenFor.inMilliseconds);

  void prime(Iterable<String> visitorIds) {
    final t = _now();
    _prune(t);
    for (final id in visitorIds) {
      _seen[id] = t;
    }
    _primed = true;
  }

  void unprime() => _primed = false;

  bool shouldPlay(String visitorId, {required bool known}) {
    final t = _now();
    _prune(t);
    final wasSeen = _seen.containsKey(visitorId);
    _seen[visitorId] = t;
    if (!_primed || known || wasSeen) return false;
    if (t - _lastPlayedAt < minGap.inMilliseconds) return false;
    _lastPlayedAt = t;
    return true;
  }
}

/// The phone's text-to-speech in English at full volume and normal speed.
class PhoneSpeaker {
  final FlutterTts _tts = FlutterTts();
  bool _ready = false;
  void Function()? _onEnd;

  Future<void> init() async {
    try {
      await _tts.awaitSpeakCompletion(false);
      await _tts.setLanguage('en-US');
      await _tts.setVolume(1.0);
      await _tts.setSpeechRate(0.5); // 0.5 is the normal speaking speed on Android
      await _tts.setPitch(1.0);
      await _tts.setQueueMode(1); // add, never cut off a phrase that is still speaking
      void done() {
        final f = _onEnd;
        _onEnd = null;
        f?.call();
      }

      _tts.setCompletionHandler(done);
      _tts.setCancelHandler(done);
      _tts.setErrorHandler((_) => done());
      _ready = true;
    } catch (_) {
      _ready = false; // no speech on this phone: the chat alerts still work
    }
  }

  /// For a voice alert in the background: speaks and waits until it is done.
  Future<void> speakAndWait(String text) async {
    if (!_ready) return;
    try {
      await _tts.awaitSpeakCompletion(true);
      await _tts.speak(text).timeout(voiceMaxSpeak);
    } catch (_) {}
  }

  bool speak(String text, {required bool interrupt, required void Function() onEnd}) {
    if (!_ready) return false;
    () async {
      try {
        if (interrupt) await _tts.stop();
        _onEnd = onEnd;
        final result = await _tts.speak(text);
        if (result != 1) {
          _onEnd = null;
          onEnd();
        }
      } catch (_) {
        _onEnd = null;
        onEnd();
      }
    }();
    return true;
  }
}
