import 'texts.dart';

// Active / Recent / Archive, the same rules as the web list
// (frontend/src/pages/admin/livechat/chatBuckets.js): from the time of the
// chat's last message; the day is the India calendar day (+05:30).
const activeWindowMs = 10 * 60 * 1000;
const _istOffsetMs = 19800000; // 5 h 30 min
const _dayMs = 86400000;

int istDayStart(int ms) => ((ms + _istOffsetMs) ~/ _dayMs) * _dayMs - _istOffsetMs;

int activityAt(Json row) {
  final t = parseTime(row['lastMessageAt'] ?? row['startedAt']);
  return t?.millisecondsSinceEpoch ?? 0;
}

/// "active" | "recent" | "archive". A chat waiting in the Queue is always active.
String bucketOf(Json row, int nowMs) {
  final at = activityAt(row);
  if (at <= 0) return 'active'; // never hide a chat because of a bad date
  if (nowMs - at < activeWindowMs) return 'active';
  if (row['mode'] == 'queue') return 'active';
  return at >= istDayStart(nowMs) ? 'recent' : 'archive';
}

const recentTitle = 'Recent (temp archive)';

/// The list sections of the web chat list (ChatList.jsx), in order.
List<(String, bool Function(Json row, String bucket))> groupsFor(String view, String me) {
  bool active(String b) => b == 'active';
  String assignee(Json r) => str(asJson(r['assignee'])['id']);
  if (view == 'live') {
    return [
      ('Queue', (r, b) => active(b) && r['mode'] == 'queue'),
      ('My chats', (r, b) => active(b) && r['mode'] == 'live' && assignee(r) == me),
      ('Other agents', (r, b) => active(b) && r['mode'] == 'live' && assignee(r) != me),
      ('Back with the AI', (r, b) => active(b) && r['mode'] == 'ai'),
      ('Ended or resolved', (r, b) => active(b) && r['mode'] == 'archived'),
      (recentTitle, (r, b) => b == 'recent'),
    ];
  }
  return [
    ('Talking to the AI', (r, b) => active(b) && r['mode'] != 'archived'),
    ('Ended or resolved', (r, b) => active(b) && r['mode'] == 'archived'),
    (recentTitle, (r, b) => b == 'recent'),
  ];
}
