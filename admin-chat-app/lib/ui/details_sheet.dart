import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../core/api_client.dart';
import '../core/config.dart';
import '../livechat/hub.dart';
import '../livechat/texts.dart';
import 'theme.dart';
import 'widgets.dart';

/// The patient panel of the web (ChatDetailsPanel.jsx) as a sheet.
void showDetailsSheet(BuildContext context, {required Json detail, required String conversationId, required Future<void> Function() onChanged}) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    builder: (_) => DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.85,
      maxChildSize: 0.95,
      builder: (context, scroll) => _Details(detail: detail, conversationId: conversationId, onChanged: onChanged, scroll: scroll),
    ),
  );
}

class _Details extends StatefulWidget {
  const _Details({required this.detail, required this.conversationId, required this.onChanged, required this.scroll});

  final Json detail;
  final String conversationId;
  final Future<void> Function() onChanged;
  final ScrollController scroll;

  @override
  State<_Details> createState() => _DetailsState();
}

class _DetailsState extends State<_Details> {
  late final ApiClient api = context.read<ApiClient>();
  late final Json p = asJson(widget.detail['panel']);
  late final Json c = asJson(widget.detail['conversation']);
  late final Json contact = asJson(p['contact']);
  late final _name = TextEditingController(text: str(contact['name']));
  late final _phone = TextEditingController(text: str(contact['phone']));
  late final _email = TextEditingController(text: str(contact['email']));
  final _tag = TextEditingController();
  late List<String> _tags = (p['tags'] is List ? (p['tags'] as List).map(str).toList() : <String>[]);
  Map<String, String> _contactErrors = {};
  bool _saved = false;
  bool _summaryBusy = false;
  String _summary = '';

  String get _base => '${AppConfig.lc}/conversations/${widget.conversationId}';

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _email.dispose();
    _tag.dispose();
    super.dispose();
  }

  Future<void> _saveContact() async {
    try {
      await api.dio.put('$_base/contact', data: {'name': _name.text, 'phone': _phone.text, 'email': _email.text});
      setState(() {
        _contactErrors = {};
        _saved = true;
      });
      widget.onChanged();
    } catch (e) {
      final errors = errorData(e)['errors'];
      setState(() {
        _saved = false;
        _contactErrors = errors is Map ? errors.map((k, v) => MapEntry('$k', '$v')) : {'form': errorText(e)};
      });
    }
  }

  Future<void> _saveTags(List<String> tags) async {
    final before = _tags;
    setState(() => _tags = tags);
    try {
      await api.dio.put('$_base/tags', data: {'tags': tags});
      widget.onChanged();
    } catch (e) {
      if (!mounted) return;
      setState(() => _tags = before);
      showSnack(context, errorText(e));
    }
  }

  Future<void> _askSummary() async {
    setState(() {
      _summaryBusy = true;
      _summary = '';
    });
    try {
      final res = await api.dio.post('$_base/summary');
      _summary = str(asJson(res.data)['summary']);
    } catch (e) {
      final code = errorData(e)['error'];
      _summary = code == 'no_content' || code == 'no_chat'
          ? 'No messages yet, so there is nothing to summarize.'
          : code == 'rate_limited'
              ? 'Too many requests. Wait a moment and try again.'
              : 'The AI summary is unavailable right now.';
    }
    if (mounted) setState(() => _summaryBusy = false);
  }

  Widget _kv(String k, String v) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 3),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(width: 120, child: Text(k, style: TextStyle(color: context.muted))),
        Expanded(child: SelectableText(v.isEmpty ? '–' : v)),
      ],
    ),
  );

  Widget _section(String title, List<Widget> children, {bool open = true}) => ExpansionTile(
    initiallyExpanded: open,
    title: Text(title),
    childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
    expandedCrossAxisAlignment: CrossAxisAlignment.start,
    children: children,
  );

  @override
  Widget build(BuildContext context) {
    final now = context.select<LiveChatHub, int>((h) => h.serverNow);
    final location = asJson(p['location']);
    final info = asJson(p['info']);
    final visit = asJson(p['visit']);
    final ctx = asJson(p['context']);
    final counts = asJson(p['counts']);
    final hasName = str(contact['name']).isNotEmpty;
    final where = [location['city'], location['state'], location['country']].map(str).where((s) => s.isNotEmpty).join(', ');
    final mode = str(c['mode']);
    final closed = mode == 'archived';
    final online = visit['online'] == true;
    final activity = !online ? 'Left the website' : mode == 'queue' ? 'Waiting for agent' : closed ? 'Chat ended' : 'Chatting';
    final startMs = parseTime(info['liveStartedAt'] ?? info['startedAt'])?.millisecondsSinceEpoch ?? now;
    final endMs = closed && info['closedAt'] != null ? (parseTime(info['closedAt'])?.millisecondsSinceEpoch ?? now) : now;
    final rating = asJson(info['rating']);
    final stars = (rating['stars'] as num?)?.toInt() ?? 0;
    final pages = asJsonList(p['pages']);
    final recent = asJsonList(p['recent']);
    final assignee = asJson(info['assignee']);

    return ListView(
      controller: widget.scroll,
      children: [
        ListTile(
          leading: Avatar(label: hasName ? initials(str(contact['name'])) : 'V', kind: hasName ? 'patient' : 'anon', online: online),
          title: Text(hasName ? str(contact['name']) : chatName(c)),
          subtitle: Text(activity),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _kv('Email', str(contact['email']).isEmpty ? 'No email yet' : str(contact['email'])),
              _kv('Phone', str(contact['phone']).isEmpty ? 'No phone number' : str(contact['phone'])),
              _kv('Location', where.isEmpty ? 'Location unknown' : '$where ${flag(str(location['countryCode']))}'.trim()),
              Wrap(
                spacing: 6,
                children: [
                  Chip(label: Text('Chats ${counts['chats'] ?? 0}')),
                  Chip(label: Text('Tickets ${counts['tickets'] ?? 0}')),
                  Chip(label: Text('Visits ${counts['visits'] ?? 0}')),
                  Chip(label: Text(p['returning'] == true ? 'Returning visitor' : 'First visit')),
                ],
              ),
              const SizedBox(height: 6),
              OutlinedButton(
                onPressed: _summaryBusy ? null : _askSummary,
                child: const Text('Tell me about this patient'),
              ),
              if (_summaryBusy || _summary.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(_summaryBusy ? 'Reading the chat…' : _summary),
                ),
            ],
          ),
        ),
        _section('Qualification', [
          TextField(controller: _name, decoration: const InputDecoration(labelText: 'Name', isDense: true)),
          const SizedBox(height: 8),
          TextField(controller: _phone, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'Phone', isDense: true)),
          const SizedBox(height: 8),
          TextField(controller: _email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email', isDense: true)),
          for (final e in _contactErrors.values)
            Padding(padding: const EdgeInsets.only(top: 6), child: Text(e, style: TextStyle(color: context.colors.error))),
          const SizedBox(height: 8),
          Row(children: [
            FilledButton(onPressed: _saveContact, child: const Text('Save contact')),
            if (_saved) const Padding(padding: EdgeInsets.only(left: 12), child: Text('Saved')),
          ]),
        ], open: !hasName),
        _section('Patient context', [
          _kv('Topic', str(ctx['topic'])),
          _kv('Source', str(ctx['source'])),
          _kv('Cookies', {'accepted': 'Accepted', 'declined': 'Declined'}[ctx['cookieChoice']] ?? 'Not answered'),
          if (str(ctx['summary']).isNotEmpty) Padding(padding: const EdgeInsets.only(top: 6), child: Text(str(ctx['summary']))),
        ], open: false),
        _section('Chat info', [
          _kv('Assignee', assignee.isNotEmpty ? str(assignee['name']) : (mode == 'ai' ? 'AI agent' : 'Nobody yet (queue)')),
          _kv('Chat ID', str(info['chatId'])),
          _kv(info['liveStartedAt'] != null ? 'Live duration' : 'Duration', duration((endMs - startMs) / 1000)),
          if (closed || stars > 0) _kv('Rating', stars > 0 ? '${'★' * stars}${'☆' * (5 - stars)}' : 'Not rated'),
          _kv('Started on', str(asJson(info['startedPage'])['path']).isEmpty ? '' : '…humancareconnect.co${asJson(info['startedPage'])['path']}'),
        ]),
        _section('Chat tags', [
          Wrap(
            spacing: 6,
            children: [for (final t in _tags) InputChip(label: Text(t), onDeleted: () => _saveTags(_tags.where((x) => x != t).toList()))],
          ),
          TextField(
            controller: _tag,
            maxLength: 40,
            decoration: const InputDecoration(hintText: '+ Add a tag (e.g. booking, refund)', isDense: true, counterText: ''),
            onSubmitted: (v) {
              final tag = v.trim();
              _tag.clear();
              if (tag.isNotEmpty) _saveTags([..._tags, tag]);
            },
          ),
        ]),
        _section('Recent conversations', [
          if (recent.isEmpty) const Text('No earlier conversations'),
          for (final r in recent)
            _kv(dayWord(r['startedAt']), '${str(r['topic']).isEmpty ? 'Chat' : str(r['topic'])} · ${str(r['status'])}'),
        ], open: false),
        _section('Visited pages (${pages.length})', [
          if (pages.isEmpty) const Text('Not tracked. This visitor has not accepted cookies, so only the chat is recorded.'),
          for (final page in pages.reversed)
            _kv(duration((page['seconds'] as num?) ?? 0), str(page['title']).isEmpty ? str(page['path']) : str(page['title'])),
        ], open: false),
        _section('Visit info', [
          _kv('Device', [visit['device'], visit['os'], visit['browser']].map(str).where((s) => s.isNotEmpty).join(' · ')),
          _kv('Referring page', str(visit['referrer']).isEmpty ? 'Direct' : str(visit['referrer'])),
          _kv('Visit duration', online ? duration((now - (parseTime(visit['joinedAt'])?.millisecondsSinceEpoch ?? now)) / 1000) : ''),
          _kv('IP', str(visit['ip'])),
          _kv('Location', where),
        ], open: false),
        const SizedBox(height: 24),
      ],
    );
  }
}
