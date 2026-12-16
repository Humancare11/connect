import 'package:fake_async/fake_async.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hcc_admin_chat/livechat/voice.dart';

void main() {
  group('VoiceGate (same rules as voiceAlerts.js)', () {
    late List<String> said;
    late List<void Function()> ends;
    late int clock;
    VoiceGate gate() => VoiceGate(
          now: () => clock,
          speak: (text, {required interrupt, required onEnd}) {
            said.add(interrupt ? '!$text' : text);
            ends.add(onEnd);
            return true;
          },
        );
    setUp(() {
      said = [];
      ends = [];
      clock = 1000000;
    });

    test('phrases play one at a time with a gap', () {
      fakeAsync((async) {
        final g = gate();
        g.request('ai', 'c1');
        g.request('form', 'v1');
        expect(said, ['AI chat started']);
        ends.last();
        clock += 1200;
        async.elapse(const Duration(milliseconds: 1200));
        expect(said, ['AI chat started', 'New chat form submitted']);
      });
    });

    test('a live agent request replaces a new visitor that is still speaking', () {
      fakeAsync((async) {
        final g = gate();
        g.request('visitor', 'v1');
        expect(g.request('queue', 'c1'), 'spoken');
        expect(said, ['New visitor', '!Patient wants a live agent']);
      });
    });

    test('new visitor is dropped while busy and at most every 10 seconds', () {
      fakeAsync((async) {
        final g = gate();
        g.request('ai', 'c1');
        expect(g.request('visitor', 'v1'), 'dropped');
        ends.last();
        clock += 2000;
        async.elapse(const Duration(seconds: 2));
        g.request('visitor', 'v2');
        ends.last();
        clock += 3000;
        expect(g.request('visitor', 'v3'), 'dropped');
        clock += 8000;
        expect(g.request('visitor', 'v4'), isNot('dropped'));
      });
    });

    test('the same alert for the same chat is not repeated within a minute', () {
      fakeAsync((async) {
        final g = gate();
        g.request('queue', 'c1');
        ends.last();
        clock += 30000;
        expect(g.request('queue', 'c1'), 'dropped');
        clock += 31000;
        expect(g.request('queue', 'c1'), isNot('dropped'));
      });
    });
  });

  test('VisitorGate: only new visitors after the first list', () {
    var clock = 0;
    final g = VisitorGate(now: () => clock);
    expect(g.shouldPlay('a', known: false), isFalse); // no list yet
    g.prime(['b']);
    expect(g.shouldPlay('b', known: false), isFalse); // already here
    expect(g.shouldPlay('c', known: true), isFalse); // a page change, not an arrival
    expect(g.shouldPlay('d', known: false), isTrue);
    clock += 5000;
    expect(g.shouldPlay('e', known: false), isFalse); // within 10 seconds
    clock += 6000;
    expect(g.shouldPlay('f', known: false), isTrue);
  });
}
