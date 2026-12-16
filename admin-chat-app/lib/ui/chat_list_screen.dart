import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../core/api_client.dart';
import '../core/auth.dart';
import '../core/config.dart';
import '../livechat/buckets.dart';
import '../livechat/hub.dart';
import '../livechat/texts.dart';
import 'chat_screen.dart';
import 'widgets.dart';

/// The chat list of the web (ChatList.jsx + the list half of ChatWorkspace.jsx):
/// the same sections, sorting, search and live updates.
class ChatListScreen extends StatefulWidget {
  const ChatListScreen({super.key, required this.view});

  final String view; // live | ai

  @override
  State<ChatListScreen> createState() => _ChatListScreenState();
}

class _ChatListScreenState extends State<ChatListScreen> {
  late final ApiClient api = context.read<ApiClient>();
  late final LiveChatHub hub = context.read<LiveChatHub>();
  List<Json> _rows = [];
  bool _loading = true;
  String _query = '';
  bool _searching = false;
  final Map<String, bool> _collapsed = {};
  final Set<String> _typing = {};
  final Map<String, Timer> _typingTimers = {};
  StreamSubscription<HubEvent>? _sub;
  Timer? _tick;
  Timer? _reloadTimer;
  String _lastStatus = '';
  bool _missed = false;

  bool get _live => widget.view == 'live';

  @override
  void initState() {
    super.initState();
    _load();
    _sub = hub.events.listen(_onEvent);
    // Chats move Active -> Recent -> gone on their own: re-sort every 15 s.
    _tick = Timer.periodic(const Duration(seconds: 15), (_) {
      if (mounted) setState(() {});
    });
    hub.addListener(_onHub);
  }

  @override
  void dispose() {
    _sub?.cancel();
    _tick?.cancel();
    _reloadTimer?.cancel();
    for (final t in _typingTimers.values) {
      t.cancel();
    }
    hub.removeListener(_onHub);
    super.dispose();
  }

  // Back after a dropped connection: load what happened meanwhile.
  void _onHub() {
    final status = hub.status;
    if (status == _lastStatus) return;
    if (status != 'live' && _lastStatus == 'live') _missed = true;
    if (status == 'live' && _missed) {
      _missed = false;
      _load();
    }
    _lastStatus = status;
  }

  Future<void> _load() async {
    try {
      final res = await api.dio.get('${AppConfig.lc}/conversations', queryParameters: {'view': widget.view});
      if (!mounted) return;
      setState(() => _rows = asJsonList(asJson(res.data)['conversations']));
    } catch (_) {
      // keep what we have
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _reloadSoon() {
    _reloadTimer?.cancel();
    _reloadTimer = Timer(const Duration(milliseconds: 300), _load);
  }

  void _onEvent(HubEvent e) {
    if (!mounted) return;
    final p = e.payload;
    final id = str(p['conversationId']);
    switch (e.name) {
      case 'chat:new':
      case 'queue:new':
      case 'chat:reopened':
        _reloadSoon();
      case 'chat:updated':
        final row = p['row'] is Map ? asJson(p['row']) : null;
        final belongs = row != null && row['everLive'] == true ? 'live' : 'ai';
        setState(() {
          if (row != null && belongs == widget.view) {
            final previous = _rows.where((r) => r['conversationId'] == id).firstOrNull;
            final next = {...row, 'unread': previous?['unread'] ?? 0, 'preview': previous?['preview'] ?? row['preview']};
            _rows = [next, ..._rows.where((r) => r['conversationId'] != id)]
              ..sort((a, b) => activityAt(b).compareTo(activityAt(a)));
          } else {
            _rows = _rows.where((r) => r['conversationId'] != id).toList();
          }
        });
      case 'chat:message':
        final m = asJson(p['message']);
        final sender = str(m['sender']);
        if (sender == 'note' || m['internal'] == true) break;
        final open = hub.activeConversationId == id;
        setState(() {
          _rows = _rows.map((r) {
            if (r['conversationId'] != id) return r;
            return {
              ...r,
              'lastMessageAt': m['at'],
              if (['patient', 'ai', 'agent'].contains(sender))
                'preview': {'sender': sender, 'text': str(m['text']).length > 120 ? str(m['text']).substring(0, 120) : str(m['text']), 'at': m['at']},
              if (sender == 'patient' && !open) 'unread': ((r['unread'] as num?)?.toInt() ?? 0) + 1,
            };
          }).toList();
        });
      case 'chat:typing':
        final visitor = str(p['visitorId']);
        _typingTimers.remove(visitor)?.cancel();
        setState(() {
          if (p['typing'] == true) {
            _typing.add(visitor);
            // the patient stopped if we hear nothing for a few seconds
            _typingTimers[visitor] = Timer(const Duration(seconds: 4), () {
              if (mounted) setState(() => _typing.remove(visitor));
            });
          } else {
            _typing.remove(visitor);
          }
        });
    }
  }

  Future<void> _open(Json row) async {
    final id = str(row['conversationId']);
    await Navigator.of(context).push(MaterialPageRoute(builder: (_) => ChatScreen(conversationId: id)));
    if (!mounted) return;
    setState(() => _rows = _rows.map((r) => r['conversationId'] == id ? {...r, 'unread': 0} : r).toList());
    _reloadSoon();
  }

  @override
  Widget build(BuildContext context) {
    final me = context.select<AuthService, String>((a) => a.userId);
    final now = hub.serverNow;
    final q = _query.trim().toLowerCase();
    final current = <(Json, String)>[];
    for (final r in _rows) {
      final b = bucketOf(r, now);
      if (b == 'archive') continue;
      if (q.isNotEmpty) {
        final hay = [r['name'], r['email'], r['ip'], r['city'], r['state'], r['country'], r['conversationId'], r['topic']]
            .map(str)
            .join(' ')
            .toLowerCase();
        if (!hay.contains(q)) continue;
      }
      current.add((r, b));
    }

    final children = <Widget>[];
    for (final (title, test) in groupsFor(widget.view, me)) {
      final items = current.where((e) => test(e.$1, e.$2)).map((e) => e.$1).toList()
        ..sort((a, b) => activityAt(b).compareTo(activityAt(a)));
      if (items.isEmpty) continue;
      final closed = _collapsed[title] ?? false;
      children.add(
        InkWell(
          onTap: () => setState(() => _collapsed[title] = !closed),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 12, 6),
            child: Row(
              children: [
                Text('$title  ${items.length}', style: Theme.of(context).textTheme.labelLarge),
                const Spacer(),
                Icon(closed ? Icons.expand_more : Icons.expand_less, size: 20),
              ],
            ),
          ),
        ),
      );
      if (!closed) {
        children.addAll(items.map((r) => _ChatTile(row: r, typing: _typing.contains(str(r['visitorId'])), onTap: () => _open(r))));
      }
    }

    return Scaffold(
      appBar: AppBar(
        title: _searching
            ? TextField(
                autofocus: true,
                decoration: const InputDecoration(hintText: 'Search name, email, IP or city', border: InputBorder.none),
                onChanged: (v) => setState(() => _query = v),
              )
            : Text(_live ? 'Live agent chats' : 'AI chats'),
        actions: [
          IconButton(
            icon: Icon(_searching ? Icons.close : Icons.search),
            tooltip: _searching ? 'Close search' : 'Search chats',
            onPressed: () => setState(() {
              _searching = !_searching;
              _query = '';
            }),
          ),
        ],
      ),
      body: Column(
        children: [
          const ConnectionBanner(),
          Expanded(
            child: RefreshIndicator(
              onRefresh: _load,
              child: _loading
                  ? const Center(child: CircularProgressIndicator())
                  : children.isEmpty
                      ? ListView(
                          children: [
                            Padding(
                              padding: const EdgeInsets.all(32),
                              child: Text(
                                q.isNotEmpty ? 'No chats match' : (_live ? 'No live agent chats yet' : 'No AI chats right now'),
                                textAlign: TextAlign.center,
                              ),
                            ),
                          ],
                        )
                      : ListView(children: children),
            ),
          ),
        ],
      ),
    );
  }
}

class _ChatTile extends StatelessWidget {
  const _ChatTile({required this.row, required this.typing, required this.onTap});

  final Json row;
  final bool typing;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final preview = asJson(row['preview']);
    final withReply = preview['sender'] == 'ai' || preview['sender'] == 'agent';
    final unread = (row['unread'] as num?)?.toInt() ?? 0;
    final name = str(row['name']);
    final closed = row['mode'] == 'archived';
    final handoff = handoffLabels[row['handoffReason']] ?? '';
    final muted = Theme.of(context).textTheme.bodySmall?.color;
    return Opacity(
      opacity: closed ? 0.65 : 1,
      child: ListTile(
        onTap: onTap,
        leading: Avatar(label: name.isNotEmpty ? initials(name) : 'V', kind: name.isNotEmpty ? 'patient' : 'anon', online: row['online'] == true),
        title: Row(
          children: [
            Expanded(child: Text(chatName(row), maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontWeight: unread > 0 ? FontWeight.w700 : FontWeight.w500))),
            Text(timeOf(preview['at'] ?? row['lastMessageAt']), style: Theme.of(context).textTheme.bodySmall),
          ],
        ),
        subtitle: Row(
          children: [
            if (typing)
              Expanded(child: Text('typing…', style: TextStyle(color: Theme.of(context).colorScheme.primary, fontStyle: FontStyle.italic)))
            else ...[
              if (withReply) Icon(Icons.reply, size: 14, color: muted),
              Expanded(
                child: Text(
                  str(preview['text']).isNotEmpty ? str(preview['text']) : (handoff.isNotEmpty ? handoff : ''),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
            if (unread > 0) Badge(label: Text('$unread')),
          ],
        ),
      ),
    );
  }
}
