import 'dart:async';

import 'package:dio/dio.dart';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core/alerts.dart';
import '../core/api_client.dart';
import '../core/auth.dart';
import '../core/config.dart';
import '../livechat/hub.dart';
import '../livechat/texts.dart';
import 'composer.dart';
import 'details_sheet.dart';
import 'file_bubble.dart';
import 'theme.dart';
import 'widgets.dart';

/// One conversation (the web's ChatConversation.jsx + the actions of
/// ChatWorkspace.jsx): messages, take over / hand back / resolve, replies,
/// notes, files, translation, block IP. The same rules decide what is allowed.
class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key, required this.conversationId});

  final String conversationId;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  late final ApiClient api = context.read<ApiClient>();
  late final LiveChatHub hub = context.read<LiveChatHub>();
  late final AuthService auth = context.read<AuthService>();
  final _composer = ComposerController();
  final _scroll = ScrollController();

  Json? _detail;
  String _detailError = '';
  bool _busy = false;
  String _error = '';
  String _info = '';
  Json _canned = const {'agentName': '', 'replies': []};
  bool _typing = false;
  Timer? _typingTimer;
  Timer? _readTimer;
  StreamSubscription<HubEvent>? _sub;
  int _lastTypingSent = 0;
  int _unseen = 0;
  String _lastStatus = '';
  bool _missed = false;

  // Translation (this admin only; the patient never sees any of it)
  Json? _detected;
  String _view = 'original';
  final Map<String, Json> _translations = {};
  final Set<String> _originals = {};
  final Set<String> _asked = {};
  bool _translating = false;
  String _transError = '';

  String get _id => widget.conversationId;
  String get _base => '${AppConfig.lc}/conversations/$_id';
  Json get _c => asJson(_detail?['conversation']);
  List<Json> get _messages => asJsonList(_detail?['messages']);

  @override
  void initState() {
    super.initState();
    hub.activeConversationId = _id;
    Alerts.clearFor(_id);
    _sub = hub.events.listen(_onEvent);
    hub.addListener(_onHub);
    _scroll.addListener(() {
      if (_scroll.hasClients && _scroll.offset < 80 && _unseen > 0) setState(() => _unseen = 0);
    });
    _load(first: true);
    api.dio.get('${AppConfig.lc}/canned-replies').then((res) {
      final d = asJson(res.data);
      if (mounted) setState(() => _canned = {'agentName': str(d['agentName']), 'replies': d['replies'] ?? []});
    }).catchError((_) {});
  }

  @override
  void dispose() {
    if (hub.activeConversationId == _id) hub.activeConversationId = '';
    _sub?.cancel();
    hub.removeListener(_onHub);
    _typingTimer?.cancel();
    _readTimer?.cancel();
    _scroll.dispose();
    super.dispose();
  }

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

  Future<void> _load({bool first = false}) async {
    try {
      final res = await api.dio.get(_base);
      if (!mounted) return;
      final data = asJson(res.data);
      setState(() {
        if (first) _view = data['view'] == 'en' ? 'en' : 'original';
        _detail = data;
        _detailError = '';
      });
      hub.refreshUnread();
      _translateIfNeeded();
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _detail = null;
        _detailError = errorStatus(e) == 404 ? 'This chat no longer exists.' : 'Could not load this chat.';
      });
    }
  }

  void _addMessage(Json m) {
    final d = _detail;
    if (d == null) return;
    final list = _messages;
    if (list.any((x) => x['id'] == m['id'])) return;
    final atBottom = !_scroll.hasClients || _scroll.offset < 80;
    setState(() {
      _detail = {...d, 'messages': [...list, m]};
      if (!atBottom) _unseen += 1;
    });
    _translateIfNeeded();
  }

  void _onEvent(HubEvent e) {
    if (!mounted) return;
    final p = e.payload;
    if (str(p['conversationId']) != _id && e.name != 'chat:typing') return;
    switch (e.name) {
      case 'chat:updated':
        _load();
      case 'chat:message':
        final m = asJson(p['message']);
        _addMessage(m);
        if (m['sender'] == 'patient') {
          _readTimer?.cancel();
          _readTimer = Timer(const Duration(milliseconds: 500), () {
            api.dio.post('$_base/read').then((_) => hub.refreshUnread()).catchError((_) {});
          });
          setState(() => _typing = false);
        }
      case 'chat:typing':
        if (_detail == null || str(p['visitorId']) != str(_c['visitorId'])) return;
        _typingTimer?.cancel();
        setState(() => _typing = p['typing'] == true);
        if (_typing) {
          _typingTimer = Timer(const Duration(seconds: 4), () {
            if (mounted) setState(() => _typing = false);
          });
        }
    }
  }

  // ── Actions ──────────────────────────────────────────────────────────────

  /// Runs a request; shows the server's reason on failure (e.g. someone else already took the chat) and reloads.
  Future<Json?> _act(Future<Response<dynamic>> Function() request) async {
    setState(() {
      _busy = true;
      _error = '';
      _info = '';
    });
    try {
      final res = await request();
      return asJson(res.data);
    } catch (e) {
      if (mounted) setState(() => _error = errorText(e));
      _load();
      return null;
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _simple(String path) async {
    final r = await _act(() => api.dio.post('$_base/$path'));
    if (r != null) _load();
  }

  Future<bool> _send(String text, String? sourceText) async {
    final r = await _act(() => api.dio.post('$_base/messages', data: {'text': text, 'sourceText': ?sourceText}));
    if (r == null) return false;
    _addMessage(asJson(r['message']));
    _toBottom();
    _load(); // the chat may have moved to Live agent chats
    return true;
  }

  Future<bool> _note(String text) async {
    final r = await _act(() => api.dio.post('$_base/notes', data: {'text': text}));
    if (r == null) return false;
    _addMessage(asJson(r['message']));
    _toBottom();
    return true;
  }

  Future<bool> _sendFile(PlatformFile file) async {
    final ext = file.name.split('.').last.toLowerCase();
    final type = ext == 'pdf' ? DioMediaType('application', 'pdf') : DioMediaType('image', ext == 'png' ? 'png' : 'jpeg');
    final MultipartFile part;
    try {
      part = file.path != null
          ? await MultipartFile.fromFile(file.path!, filename: file.name, contentType: type)
          : MultipartFile.fromBytes(await file.readAsBytes(), filename: file.name, contentType: type);
    } catch (_) {
      if (mounted) setState(() => _error = 'Could not read that file.');
      return false;
    }
    final r = await _act(() => api.dio.post('$_base/files', data: FormData.fromMap({'file': part})));
    if (r == null) return false;
    _addMessage(asJson(r['message']));
    _toBottom();
    _load();
    return true;
  }

  Future<String> _suggest() async {
    final r = await _act(() => api.dio.post('$_base/suggest'));
    return str(r?['reply']);
  }

  Future<Json> _translateReply(String text) async {
    try {
      final res = await api.dio.post('$_base/translate-reply', data: {'text': text});
      return {'ok': true, 'text': str(asJson(res.data)['text'])};
    } catch (e) {
      return {'ok': false, 'status': errorStatus(e)};
    }
  }

  Future<Json> _detect() async {
    try {
      final res = await api.dio.post('$_base/detect-language');
      final d = asJson(res.data);
      final language = d['language'] is Map ? asJson(d['language']) : null;
      if (language != null && mounted) setState(() => _detected = language);
      return {'language': language, 'reason': str(d['reason'])};
    } catch (e) {
      return {'language': null, 'reason': errorStatus(e) == 429 ? 'busy' : 'failed'};
    }
  }

  Future<String> _fileUrl(Json file, String purpose) async {
    final res = await api.dio.get('${AppConfig.lc}/files/${file['id']}/url', queryParameters: {'purpose': purpose});
    final url = str(asJson(res.data)['url']);
    if (url.isEmpty) throw StateError('no link');
    return url;
  }

  Future<void> _openFile(Json file, {String purpose = 'open'}) async {
    try {
      final url = await _fileUrl(file, purpose);
      final ok = await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
      if (!ok && mounted) setState(() => _error = 'Could not open that file.');
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = errorStatus(e) == 502
          ? 'The file storage is not reachable right now. Try again in a moment.'
          : (purpose == 'download' ? 'Could not download that file.' : 'Could not open that file.'));
    }
  }

  Future<void> _blockIp() async {
    final ip = str(_c['ip']);
    if (ip.isEmpty) return;
    final yes = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('Block IP $ip?'),
        content: const Text('Its chats are closed and it cannot connect again until you unblock it (Real-time visitors > Blocked IPs on the web).'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Block IP')),
        ],
      ),
    );
    if (yes != true) return;
    final r = await _act(() => api.dio.post('$_base/block-ip', data: {'reason': 'Blocked from a chat'}));
    if (r != null) _load();
  }

  Future<void> _copyLink() async {
    final page = _c['everLive'] == true ? 'agent-chats' : 'ai-chats';
    await Clipboard.setData(ClipboardData(text: '${AppConfig.apiBase}/admin-dashboard/live-chat/$page/$_id'));
    if (mounted) setState(() => _info = 'Chat link copied');
  }

  void _onTyping() {
    final now = DateTime.now().millisecondsSinceEpoch;
    if (now - _lastTypingSent < 2000) return;
    _lastTypingSent = now;
    hub.emit('chat:typing', {'conversationId': _id, 'typing': true});
  }

  void _toBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) _scroll.animateTo(0, duration: const Duration(milliseconds: 200), curve: Curves.easeOut);
    });
    if (_unseen > 0) setState(() => _unseen = 0);
  }

  // ── Translation ──────────────────────────────────────────────────────────

  Json? get _language {
    final l = _c['language'];
    if (l is Map) return asJson(l);
    return _detected;
  }

  bool get _englishView => _language != null && _view == 'en';

  Future<void> _translateIfNeeded() async {
    if (!_englishView) return;
    final wanted = _messages
        .where((m) =>
            ['patient', 'ai', 'agent', 'system'].contains(m['sender']) &&
            m['internal'] != true &&
            m['file'] == null &&
            str(m['text']).isNotEmpty &&
            m['translation'] == null &&
            !_asked.contains(str(m['id'])))
        .map((m) => str(m['id']))
        .toList();
    if (wanted.isEmpty) return;
    _asked.addAll(wanted);
    setState(() => _translating = true);
    try {
      final res = await api.dio.post('$_base/translate', data: {'messageIds': wanted});
      final d = asJson(res.data);
      final failed = (d['failed'] is List) ? (d['failed'] as List).map(str).toList() : <String>[];
      _asked.removeAll(failed); // asked again the next time
      if (!mounted) return;
      setState(() {
        _translating = false;
        _transError = failed.isNotEmpty ? 'Some messages could not be translated right now' : '';
        asJson(d['translations']).forEach((k, v) => _translations[k] = asJson(v));
      });
    } catch (_) {
      _asked.removeAll(wanted);
      if (mounted) {
        setState(() {
          _translating = false;
          _transError = 'Translation unavailable right now';
        });
      }
    }
  }

  void _chooseView(String next) {
    setState(() {
      _view = next;
      _transError = '';
    });
    api.dio.put('$_base/view', data: {'view': next}).then<void>((_) {}, onError: (_) {});
    _translateIfNeeded();
  }

  // ── UI ───────────────────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    final detail = _detail;
    if (detail == null) {
      return Scaffold(
        appBar: AppBar(),
        body: Center(child: _detailError.isEmpty ? const CircularProgressIndicator() : Text(_detailError)),
      );
    }
    final c = _c;
    final me = auth.userId;
    final superadmin = auth.superadmin;
    final mode = str(c['mode']);
    final archived = mode == 'archived';
    // An archived chat that went there from the Queue today can still be joined or replied to.
    final closed = archived && c['joinable'] != true;
    final assignee = asJson(c['assignee']);
    final mine = str(assignee['id']) == me && me.isNotEmpty;
    final heldByOther = mode == 'live' && !mine;
    final canTakeOver = !closed && (mode == 'ai' || mode == 'queue' || archived || (heldByOther && superadmin));
    final canHandBack = mode == 'live' && (mine || superadmin);
    final canResolve = !closed && !archived && (!heldByOther || superadmin);
    final notesOnly = closed || heldByOther;
    final heading = chatName(c);
    final aiName = str(detail['aiName']).isEmpty ? AppConfig.defaultAiName : str(detail['aiName']);
    final messages = _messages;
    final panel = asJson(detail['panel']);
    final startedAt = asJson(panel['info'])['startedAt'] ?? c['startedAt'];

    String subtitle;
    if (heldByOther) {
      subtitle = 'held by ${str(assignee['name'])}';
    } else if (mode == 'queue') {
      final why = handoffLabels[c['handoffReason']] ?? '';
      subtitle = 'Waiting for an agent${why.isEmpty ? '' : ' · $why'}';
    } else if (mode == 'ai') {
      subtitle = 'With $aiName';
    } else if (mode == 'live') {
      subtitle = 'With you';
    } else {
      final why = closedLabels[c['closedReason']] ?? '';
      subtitle = closed ? 'Chat ended${why.isEmpty ? '' : ' · $why'}' : 'Ended, can still be joined today';
    }

    final banner = _error.isNotEmpty || _transError.isNotEmpty ? (_error.isNotEmpty ? _error : _transError) : _info;
    final bannerIsError = _error.isNotEmpty || _transError.isNotEmpty;

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(heading, maxLines: 1, overflow: TextOverflow.ellipsis),
            Text(subtitle, style: Theme.of(context).textTheme.bodySmall),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Add an internal note',
            icon: const Icon(Icons.sticky_note_2_outlined),
            onPressed: _composer.startNote,
          ),
          IconButton(
            tooltip: 'Patient details',
            icon: const Icon(Icons.person_outline),
            onPressed: () => showDetailsSheet(context, detail: detail, conversationId: _id, onChanged: _load),
          ),
          PopupMenuButton<String>(
            onSelected: (v) {
              if (v == 'block') _blockIp();
              if (v == 'link') _copyLink();
            },
            itemBuilder: (context) => [
              const PopupMenuItem(value: 'link', child: Text('Copy chat link')),
              if (str(c['ip']).isNotEmpty)
                PopupMenuItem(value: 'block', enabled: !_busy, child: Text('Block IP ${c['ip']}')),
            ],
          ),
        ],
      ),
      body: Column(
        children: [
          const ConnectionBanner(),
          if (canTakeOver || canHandBack || canResolve)
            Padding(
              padding: const EdgeInsets.fromLTRB(8, 6, 8, 2),
              child: Wrap(
                spacing: 8,
                runSpacing: 4,
                children: [
                  if (canTakeOver)
                    FilledButton(
                      onPressed: _busy ? null : () => _simple('takeover'),
                      child: Text(heldByOther ? 'Take over from ${str(assignee['name'])}' : 'Take over chat'),
                    ),
                  if (canHandBack)
                    FilledButton.tonal(onPressed: _busy ? null : () => _simple('handback'), child: const Text('Hand back to AI')),
                  if (canResolve)
                    OutlinedButton(onPressed: _busy ? null : () => _simple('resolve'), child: const Text('Resolve')),
                ],
              ),
            ),
          if (banner.isNotEmpty)
            Material(
              color: bannerIsError ? context.colors.errorContainer : context.colors.secondaryContainer,
              child: ListTile(
                dense: true,
                title: Text(banner),
                trailing: IconButton(
                  icon: const Icon(Icons.close, size: 18),
                  onPressed: () => setState(() {
                    _error = '';
                    _transError = '';
                    _info = '';
                  }),
                ),
              ),
            ),
          Expanded(
            child: Stack(
              children: [
                ListView.builder(
                  controller: _scroll,
                  reverse: true,
                  padding: const EdgeInsets.fromLTRB(10, 8, 10, 8),
                  itemCount: messages.length + 2,
                  itemBuilder: (context, i) {
                    if (i == 0) {
                      return _typing
                          ? Padding(
                              padding: const EdgeInsets.all(8),
                              child: Text('$heading is typing…', style: TextStyle(color: context.muted, fontStyle: FontStyle.italic)),
                            )
                          : const SizedBox.shrink();
                    }
                    if (i == messages.length + 1) {
                      return Padding(
                        padding: const EdgeInsets.symmetric(vertical: 8),
                        child: Center(child: Text('Started · ${dayWord(startedAt)} ${timeOf(startedAt)}', style: Theme.of(context).textTheme.bodySmall)),
                      );
                    }
                    final index = messages.length - i;
                    final m = messages[index];
                    final first = _groupKey(m).isEmpty || _groupKey(m) != _groupKey(index > 0 ? messages[index - 1] : null);
                    return _MessageView(
                      m: m,
                      first: first,
                      c: c,
                      aiName: aiName,
                      language: _language,
                      translation: _englishView ? (_translations[str(m['id'])] ?? (m['translation'] is Map ? asJson(m['translation']) : null)) : null,
                      shownOriginal: _originals.contains(str(m['id'])),
                      onToggleOriginal: () => setState(() {
                        final id = str(m['id']);
                        if (!_originals.remove(id)) _originals.add(id);
                      }),
                      getUrl: _fileUrl,
                      onOpen: (f) => _openFile(f),
                      onDownload: (f) => _openFile(f, purpose: 'download'),
                    );
                  },
                ),
                if (_unseen > 0)
                  Positioned(
                    bottom: 8,
                    left: 0,
                    right: 0,
                    child: Center(
                      child: ActionChip(label: const Text('↓ New messages'), onPressed: _toBottom),
                    ),
                  ),
              ],
            ),
          ),
          Composer(
            key: ValueKey(_id),
            controller: _composer,
            conversation: c,
            notesOnly: notesOnly,
            heldByOther: heldByOther,
            mine: mine,
            closed: closed,
            busy: _busy,
            canned: _canned,
            language: _language,
            canDetect: _language == null && c['languageUnknown'] == true,
            view: _view,
            translating: _translating,
            onChooseView: _chooseView,
            onDetect: _detect,
            onSend: _send,
            onNote: _note,
            onSuggest: _suggest,
            onTranslateReply: _translateReply,
            onAttach: _sendFile,
            onTyping: _onTyping,
            onNotice: (t) => setState(() => _transError = t),
          ),
        ],
      ),
    );
  }
}

/// Messages from the same sender in a row share one label and avatar.
String _groupKey(Json? m) {
  if (m == null) return '';
  switch (m['sender']) {
    case 'patient':
      return 'p';
    case 'ai':
      return 'ai';
    case 'agent':
      return 'a:${str(m['agentName'])}';
  }
  return '';
}

class _MessageView extends StatelessWidget {
  const _MessageView({
    required this.m,
    required this.first,
    required this.c,
    required this.aiName,
    required this.language,
    required this.translation,
    required this.shownOriginal,
    required this.onToggleOriginal,
    required this.getUrl,
    required this.onOpen,
    required this.onDownload,
  });

  final Json m;
  final bool first;
  final Json c;
  final String aiName;
  final Json? language;
  final Json? translation;
  final bool shownOriginal;
  final VoidCallback onToggleOriginal;
  final Future<String> Function(Json file, String purpose) getUrl;
  final void Function(Json file) onOpen;
  final void Function(Json file) onDownload;

  Widget _text(BuildContext context, Color? color) {
    final text = str(m['text']);
    final t = translation;
    if (t == null) return SelectableText(text, style: TextStyle(color: color));
    final from = str(t['fromName']).isEmpty ? 'the original language' : str(t['fromName']);
    final small = TextStyle(fontSize: 12, color: color?.withValues(alpha: 0.75));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        SelectableText(shownOriginal ? text : str(t['text']), style: TextStyle(color: color)),
        const SizedBox(height: 2),
        GestureDetector(
          onTap: onToggleOriginal,
          child: Text(
            shownOriginal ? 'Original ($from) · Show English' : 'Translated from $from · Show original',
            style: small.copyWith(decoration: TextDecoration.underline),
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final sender = str(m['sender']);
    final small = Theme.of(context).textTheme.bodySmall;
    if (sender == 'system') {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Align(
          alignment: Alignment.centerRight,
          child: DefaultTextStyle.merge(
            style: TextStyle(fontSize: 12, color: context.muted),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                _text(context, context.muted),
                Text('${timeOf(m['at'])}${m['internal'] == true ? ' · team only' : ''}', style: small),
              ],
            ),
          ),
        ),
      );
    }
    if (sender == 'note') {
      return Container(
        margin: const EdgeInsets.symmetric(vertical: 6),
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(color: context.noteBg, borderRadius: BorderRadius.circular(10), border: Border.all(color: context.noteInk.withValues(alpha: 0.3))),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SelectableText.rich(TextSpan(children: [
              TextSpan(text: 'Internal note: ', style: TextStyle(fontWeight: FontWeight.w700, color: context.noteInk)),
              TextSpan(text: str(m['text']), style: TextStyle(color: context.noteInk)),
            ])),
            const SizedBox(height: 4),
            Text('Team only · ${str(m['agentName']).isEmpty ? '' : '${m['agentName']} · '}${timeOf(m['at'])}', style: small),
          ],
        ),
      );
    }

    final file = m['file'] is Map ? asJson(m['file']) : null;
    final patient = sender == 'patient';
    final ai = sender == 'ai';
    final bg = patient ? Theme.of(context).colorScheme.surfaceContainerHighest : (ai ? context.aiBubble : context.bubble);
    final ink = patient ? null : (ai ? context.aiInk : context.bubbleInk);
    final body = file != null
        ? FileBubble(file: file, getUrl: getUrl, onOpen: onOpen, onDownload: onDownload)
        : _text(context, ink);
    final name = str(c['name']);
    final label = patient ? (name.isNotEmpty ? name : (str(c['ip']).isNotEmpty ? str(c['ip']) : 'Patient')) : (ai ? aiName : (str(m['agentName']).isEmpty ? 'Agent' : str(m['agentName'])));
    final source = str(m['sourceText']);

    final bubble = Container(
      constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.75),
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 6),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(14)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          body,
          if (source.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Text(
                'Your English: $source${language != null ? ' (sent in ${language!['name']})' : ''}',
                style: TextStyle(fontSize: 12, color: ink?.withValues(alpha: 0.75)),
              ),
            ),
          const SizedBox(height: 2),
          Text(stamp(m['at']), style: TextStyle(fontSize: 11, color: (ink ?? context.muted).withValues(alpha: 0.7))),
        ],
      ),
    );

    final avatar = first
        ? Avatar(
            size: 28,
            label: patient ? (name.isNotEmpty ? initials(name) : 'P') : (ai ? 'AI' : initials(str(m['agentName']).isEmpty ? 'Agent' : str(m['agentName']))),
            kind: patient ? (name.isNotEmpty ? 'patient' : 'anon') : (ai ? 'ai' : 'me'),
          )
        : const SizedBox(width: 28);

    final column = Column(
      crossAxisAlignment: patient ? CrossAxisAlignment.start : CrossAxisAlignment.end,
      children: [
        if (first) Padding(padding: const EdgeInsets.only(bottom: 2, left: 4, right: 4), child: Text(label, style: small)),
        bubble,
      ],
    );

    return Padding(
      padding: EdgeInsets.only(top: first ? 10 : 3),
      child: Row(
        mainAxisAlignment: patient ? MainAxisAlignment.start : MainAxisAlignment.end,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: patient
            ? [avatar, const SizedBox(width: 6), Flexible(child: column)]
            : [Flexible(child: column), const SizedBox(width: 6), avatar],
      ),
    );
  }
}
