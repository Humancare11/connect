import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../core/api_client.dart';
import '../core/config.dart';
import '../livechat/hub.dart';
import '../livechat/texts.dart';
import 'chat_screen.dart';
import 'theme.dart';
import 'widgets.dart';

/// Real-time visitors (the web's AdminLiveVisitors.jsx): who is on the website
/// now, with Join / View chat / Start chat.
class VisitorsScreen extends StatefulWidget {
  const VisitorsScreen({super.key});

  @override
  State<VisitorsScreen> createState() => _VisitorsScreenState();
}

class _VisitorsScreenState extends State<VisitorsScreen> {
  String _query = '';
  bool _searching = false;
  String _filter = 'all';
  String _starting = '';
  Timer? _tick;

  @override
  void initState() {
    super.initState();
    // "Time on site" ticks.
    _tick = Timer.periodic(const Duration(seconds: 5), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  void _openChat(String conversationId) {
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => ChatScreen(conversationId: conversationId)));
  }

  Future<void> _start(Json v) async {
    final id = str(v['visitorId']);
    setState(() => _starting = id);
    try {
      final res = await context.read<ApiClient>().dio.post('${AppConfig.lc}/conversations/start', data: {'visitorId': id});
      final cid = str(asJson(res.data)['conversationId']);
      if (mounted && cid.isNotEmpty) _openChat(cid);
    } catch (e) {
      if (mounted) showSnack(context, errorData(e)['error'] == 'contact_required' ? 'This visitor has left the website.' : 'Could not start the chat.');
    } finally {
      if (mounted) setState(() => _starting = '');
    }
  }

  Future<void> _block(Json v) async {
    final ip = str(v['ip']);
    if (ip.isEmpty) return;
    final yes = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('Block IP $ip?'),
        content: const Text('They cannot use the website chat until you unblock it (Blocked IPs on the web).'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Block IP')),
        ],
      ),
    );
    if (yes != true || !mounted) return;
    try {
      await context.read<ApiClient>().dio.post('${AppConfig.lc}/visitors/${v['visitorId']}/block-ip', data: {'reason': 'Blocked from the visitor list'});
      if (mounted) showSnack(context, 'IP $ip blocked');
    } catch (_) {
      if (mounted) showSnack(context, 'Could not block that IP.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final hub = context.watch<LiveChatHub>();
    final now = hub.serverNow;
    final q = _query.trim().toLowerCase();
    num joined(Json v) => (v['joinedAt'] as num?) ?? now;
    final rows = hub.visitors.values.where((v) {
      final activity = v['activity'] == 'ai' ? 'chatting' : str(v['activity']);
      if (_filter != 'all' && activity != _filter) return false;
      if (q.isEmpty) return true;
      final geo = asJson(v['geo']);
      final page = asJson(v['page']);
      return [v['name'], v['email'], v['ip'], geo['city'], geo['state'], geo['country'], geo['countryCode'], page['title'], page['path']]
          .map(str)
          .join(' ')
          .toLowerCase()
          .contains(q);
    }).toList()
      ..sort((a, b) {
        final order = (activityOrder[a['activity']] ?? 3).compareTo(activityOrder[b['activity']] ?? 3);
        return order != 0 ? order : joined(a).compareTo(joined(b));
      });

    return Scaffold(
      appBar: AppBar(
        title: _searching
            ? TextField(
                autofocus: true,
                decoration: const InputDecoration(hintText: 'Search visitors', border: InputBorder.none),
                onChanged: (v) => setState(() => _query = v),
              )
            : const Text('Real-time visitors'),
        actions: [
          IconButton(
            icon: Icon(_searching ? Icons.close : Icons.search),
            onPressed: () => setState(() {
              _searching = !_searching;
              _query = '';
            }),
          ),
          PopupMenuButton<String>(
            icon: const Icon(Icons.filter_list),
            initialValue: _filter,
            onSelected: (v) => setState(() => _filter = v),
            itemBuilder: (context) => const [
              PopupMenuItem(value: 'all', child: Text('All activity')),
              PopupMenuItem(value: 'browsing', child: Text('Browsing')),
              PopupMenuItem(value: 'chatting', child: Text('Chatting')),
              PopupMenuItem(value: 'waiting', child: Text('Waiting for agent')),
              PopupMenuItem(value: 'invited', child: Text('Invited')),
            ],
          ),
        ],
      ),
      body: Column(
        children: [
          const ConnectionBanner(),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
            child: Align(
              alignment: Alignment.centerLeft,
              child: Text('${rows.length} ${rows.length == 1 ? 'patient' : 'patients'}', style: Theme.of(context).textTheme.labelLarge),
            ),
          ),
          Expanded(
            child: rows.isEmpty
                ? Center(child: Text(hub.status == 'off' ? 'Live chat is switched off on the server.' : 'No patients match this filter'))
                : ListView.separated(
                    itemCount: rows.length,
                    separatorBuilder: (context, i) => const Divider(height: 1),
                    itemBuilder: (context, i) => _tile(context, rows[i], now),
                  ),
          ),
        ],
      ),
    );
  }

  Widget _tile(BuildContext context, Json v, int now) {
    final name = str(v['name']);
    final geo = asJson(v['geo']);
    final page = asJson(v['page']);
    final activity = str(v['activity']);
    final conversationId = str(v['conversationId']);
    final where = [geo['city'], geo['country']].map(str).where((s) => s.isNotEmpty).join(', ');
    final seconds = (now - ((v['joinedAt'] as num?) ?? now)) / 1000;
    final color = switch (activity) {
      'waiting' => warnColor,
      'chatting' || 'ai' => okColor,
      'invited' => aiColor,
      _ => context.muted,
    };
    Widget action;
    if (conversationId.isNotEmpty) {
      final waiting = activity == 'waiting';
      action = waiting
          ? FilledButton(onPressed: () => _openChat(conversationId), child: const Text('Join'))
          : OutlinedButton(onPressed: () => _openChat(conversationId), child: const Text('View chat'));
    } else {
      final busy = _starting == str(v['visitorId']);
      action = OutlinedButton(onPressed: busy ? null : () => _start(v), child: Text(busy ? 'Starting…' : 'Start chat'));
    }
    return ListTile(
      onLongPress: str(v['ip']).isEmpty ? null : () => _block(v),
      leading: Avatar(label: name.isNotEmpty ? initials(name) : 'P', kind: name.isNotEmpty ? 'patient' : 'anon'),
      title: Text(name.isNotEmpty ? name : (str(v['ip']).isNotEmpty ? str(v['ip']) : 'Visitor'), maxLines: 1, overflow: TextOverflow.ellipsis),
      subtitle: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(children: [
            Icon(Icons.circle, size: 9, color: color),
            const SizedBox(width: 4),
            Text(activityLabels[activity] ?? 'Browsing'),
            if (str(v['assignedTo']).isNotEmpty) Flexible(child: Text(' · ${v['assignedTo']}', overflow: TextOverflow.ellipsis)),
          ]),
          Text(
            [str(page['title']).isNotEmpty ? str(page['title']) : str(page['path']), duration(seconds), if (where.isNotEmpty) '$where ${flag(str(geo['countryCode']))}'.trim()]
                .where((s) => s.isNotEmpty)
                .join(' · '),
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
          ),
        ],
      ),
      isThreeLine: true,
      trailing: action,
    );
  }
}
