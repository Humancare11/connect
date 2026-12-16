import 'package:intl/intl.dart';

import '../core/api_client.dart';

// Texts and small helpers copied from the web admin live chat
// (frontend/src/pages/admin/livechat: ChatWorkspace.jsx, chatUtils.js,
// visitorUtils.js, liveChatHub.js), so the app says the same things.

typedef Json = Map<String, dynamic>;

Json asJson(Object? value) =>
    value is Map ? Map<String, dynamic>.from(value) : <String, dynamic>{};

List<Json> asJsonList(Object? value) =>
    value is List ? value.whereType<Map>().map((m) => Map<String, dynamic>.from(m)).toList() : <Json>[];

String str(Object? value) => value == null ? '' : '$value';

String errorText(Object error) {
  final data = errorData(error);
  final assignee = str(asJson(data['assignee'])['name']);
  final who = assignee.isEmpty ? 'Another agent' : assignee;
  switch (data['error']) {
    case 'assigned':
      return '$who already has this chat.';
    case 'not_assignee':
      return '$who is handling this chat. You can add internal notes.';
    case 'closed':
      return 'This chat has already ended.';
    case 'not_live':
      return 'This chat is not with an agent.';
    case 'empty_message':
      return 'Type a message first.';
    case 'message_too_long':
      return 'Messages can be up to 2,000 characters.';
    case 'rate_limited':
      return 'Too many requests. Wait a moment and try again.';
    case 'file_too_large':
      return 'That file is over 10 MB.';
    case 'unsupported_type':
      return 'Only PDF, JPG or PNG files can be sent.';
    case 'extension_mismatch':
      return "That file doesn't look like a PDF, JPG or PNG.";
    case 'empty_file':
      return 'That file is empty.';
    case 'too_many_files':
      return 'This chat has reached its limit of files.';
    case 'storage_failed':
      return 'The file storage is not reachable right now. Try again in a moment.';
    case 'ai_unavailable':
      return 'The AI assistant is unavailable right now.';
  }
  if (isOffline(error)) return 'No connection. Check your internet and try again.';
  return 'Something went wrong. Please try again.';
}

const handoffLabels = {
  'explicit_request': 'Asked for a person',
  'patient_request': 'Asked for a person',
  'account_issue': 'Account issue',
  'account_or_payment': 'Account issue',
  'technical_issue': 'Technical issue',
  'emergency': 'Emergency',
  'complaint': 'Complaint',
  'unanswered': "AI couldn't answer",
  'unsure': "AI couldn't answer",
  'ai_unavailable': 'AI unavailable',
  'ai_off': 'AI off',
  'ai_limit': 'AI reply limit',
};

const closedLabels = {
  'patient_left': 'Left',
  'patient_ended': 'Ended by patient',
  'blocked': 'Blocked',
  'inactive': 'Inactive',
};

const activityLabels = {
  'browsing': 'Browsing',
  'chatting': 'Chatting',
  'waiting': 'Waiting for agent',
  'invited': 'Invited',
  'ai': 'Chatting',
};
const activityOrder = {'waiting': 0, 'chatting': 1, 'ai': 1, 'invited': 2, 'browsing': 3};

const statusLabels = {
  'connecting': 'Connecting…',
  'live': 'Live',
  'reconnecting': 'Reconnecting…',
  'denied': 'Not authorised for live chat',
  'off': 'Live chat is switched off on the server',
};

DateTime? parseTime(Object? iso) {
  if (iso == null) return null;
  if (iso is num) return DateTime.fromMillisecondsSinceEpoch(iso.toInt());
  return DateTime.tryParse('$iso')?.toLocal();
}

String timeOf(Object? iso) {
  final t = parseTime(iso);
  return t == null ? '' : DateFormat.jm().format(t);
}

String stamp(Object? iso) {
  final t = parseTime(iso);
  if (t == null) return '';
  return DateTime.now().difference(t).inSeconds < 60 ? 'Now' : DateFormat.jm().format(t);
}

String dayWord(Object? iso) {
  final t = parseTime(iso);
  if (t == null) return '';
  final now = DateTime.now();
  if (t.year == now.year && t.month == now.month && t.day == now.day) return 'Today';
  return DateFormat.MMMd().format(t);
}

String sizeOf(num? bytes) {
  final b = bytes ?? 0;
  if (b >= 1024 * 1024) return '${(b / (1024 * 1024)).toStringAsFixed(1)} MB';
  final kb = (b / 1024).round();
  return '${kb < 1 ? 1 : kb} KB';
}

String duration(num seconds) {
  final s = seconds < 0 ? 0 : seconds.floor();
  if (s >= 3600) return '${s ~/ 3600}h ${(s % 3600) ~/ 60}m';
  return '${s ~/ 60}m ${(s % 60).toString().padLeft(2, '0')}s';
}

String initials(String name) {
  final letters = name.split(' ').where((p) => p.isNotEmpty).map((p) => p[0]).join().toUpperCase();
  return letters.length > 2 ? letters.substring(0, 2) : letters;
}

String flag(String? code) {
  final c = code ?? '';
  if (!RegExp(r'^[A-Z]{2}$').hasMatch(c)) return '';
  return String.fromCharCodes(c.codeUnits.map((u) => 0x1f1e6 + u - 65));
}

String chatName(Json row) {
  final name = str(row['name']);
  if (name.isNotEmpty) return name;
  final ip = str(row['ip']);
  return ip.isNotEmpty ? ip : 'Visitor';
}
