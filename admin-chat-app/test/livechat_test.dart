import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hcc_admin_chat/livechat/buckets.dart';
import 'package:hcc_admin_chat/livechat/texts.dart';

DioException failure(Map<String, dynamic> body, [int status = 409]) {
  final req = RequestOptions(path: '/x');
  return DioException(requestOptions: req, response: Response(requestOptions: req, statusCode: status, data: body));
}

void main() {
  // 2026-12-16 12:00 IST = 06:30 UTC
  final noonIst = DateTime.utc(2026, 12, 16, 6, 30).millisecondsSinceEpoch;
  String iso(int ms) => DateTime.fromMillisecondsSinceEpoch(ms, isUtc: true).toIso8601String();

  group('bucketOf (same rules as chatBuckets.js)', () {
    test('a message in the last 10 minutes is active', () {
      expect(bucketOf({'mode': 'live', 'lastMessageAt': iso(noonIst - 9 * 60000)}, noonIst), 'active');
    });
    test('quiet for 10 minutes but today (India) is recent', () {
      expect(bucketOf({'mode': 'live', 'lastMessageAt': iso(noonIst - 11 * 60000)}, noonIst), 'recent');
    });
    test('before India midnight is archive', () {
      // 23:50 IST the day before
      final before = DateTime.utc(2026, 12, 15, 18, 20).millisecondsSinceEpoch;
      expect(bucketOf({'mode': 'ai', 'lastMessageAt': iso(before)}, noonIst), 'archive');
    });
    test('the Queue is always active', () {
      expect(bucketOf({'mode': 'queue', 'lastMessageAt': iso(noonIst - 3 * 3600000)}, noonIst), 'active');
    });
    test('a bad date never hides a chat', () {
      expect(bucketOf({'mode': 'ai', 'lastMessageAt': 'nonsense'}, noonIst), 'active');
    });
  });

  test('live sections in the web order', () {
    final groups = groupsFor('live', 'me');
    expect(groups.map((g) => g.$1), ['Queue', 'My chats', 'Other agents', 'Back with the AI', 'Ended or resolved', recentTitle]);
    bool inGroup(String title, Json row, String bucket) => groups.firstWhere((g) => g.$1 == title).$2(row, bucket);
    expect(inGroup('My chats', {'mode': 'live', 'assignee': {'id': 'me'}}, 'active'), isTrue);
    expect(inGroup('Other agents', {'mode': 'live', 'assignee': {'id': 'you'}}, 'active'), isTrue);
    expect(inGroup('Queue', {'mode': 'queue'}, 'recent'), isFalse);
  });

  test('AI sections', () {
    expect(groupsFor('ai', 'me').map((g) => g.$1), ['Talking to the AI', 'Ended or resolved', recentTitle]);
  });

  test('server errors read like the web', () {
    expect(errorText(failure({'error': 'not_assignee', 'assignee': {'name': 'Asha'}})), 'Asha is handling this chat. You can add internal notes.');
    expect(errorText(failure({'error': 'assigned'})), 'Another agent already has this chat.');
    expect(errorText(failure({'error': 'message_too_long'}, 400)), 'Messages can be up to 2,000 characters.');
    expect(errorText(failure({}, 500)), 'Something went wrong. Please try again.');
  });

  test('small helpers', () {
    expect(initials('Ravi Kumar Sharma'), 'RK');
    expect(initials('asha'), 'A');
    expect(initials(''), '');
    expect(duration(75), '1m 15s');
    expect(duration(3720), '1h 2m');
    expect(sizeOf(500), '1 KB');
    expect(sizeOf(3 * 1024 * 1024), '3.0 MB');
    expect(flag('IN'), '🇮🇳');
    expect(chatName({'ip': '1.2.3.4'}), '1.2.3.4');
  });
}
