import 'package:file_picker/file_picker.dart';
import 'package:material_ui/material_ui.dart';

import '../livechat/texts.dart';

// The message box under a chat (the web's Composer.jsx):
//   Message / Internal note   notes are for the team and never reach the patient
//   Original | English        on a non-English chat: how this admin reads the messages
//   To <language>             type in English, translate, check, then send
//   Saved replies (#)         the # button, or type # in the box and keep typing to filter
//   Suggest a reply (AI)      puts a draft in the box; nothing is sent until the admin sends it
//   Emoji, Attach a file      PDF, JPG or PNG up to 10 MB, sent to the patient
const _emojis = ['👋', '🙂', '😊', '🙏', '👍', '✅', '🎉', '❤️', '😅', '🤝', '📎', '⏳', '💳', '📅', '🩺', '💊', '📞', '✉️', '🔄', '⭐', '👌', '😉', '🙌'];
const _extensions = ['pdf', 'jpg', 'jpeg', 'png'];
const _maxFileBytes = 10 * 1024 * 1024;

class ComposerController {
  VoidCallback? _startNote;
  void startNote() => _startNote?.call();
}

class Composer extends StatefulWidget {
  const Composer({
    super.key,
    required this.controller,
    required this.conversation,
    required this.notesOnly,
    required this.heldByOther,
    required this.mine,
    required this.closed,
    required this.busy,
    required this.canned,
    required this.language,
    required this.canDetect,
    required this.view,
    required this.translating,
    required this.onChooseView,
    required this.onDetect,
    required this.onSend,
    required this.onNote,
    required this.onSuggest,
    required this.onTranslateReply,
    required this.onAttach,
    required this.onTyping,
    required this.onNotice,
  });

  final ComposerController controller;
  final Json conversation;
  final bool notesOnly;
  final bool heldByOther;
  final bool mine;
  final bool closed;
  final bool busy;
  final Json canned; // {agentName, replies}
  final Json? language; // {code, name}
  final bool canDetect;
  final String view; // original | en
  final bool translating;
  final void Function(String view) onChooseView;
  final Future<Json> Function() onDetect; // {language, reason}
  final Future<bool> Function(String text, String? sourceText) onSend;
  final Future<bool> Function(String text) onNote;
  final Future<String> Function() onSuggest;
  final Future<Json> Function(String text) onTranslateReply; // {ok, text, status}
  final Future<bool> Function(PlatformFile file) onAttach;
  final VoidCallback onTyping;
  final void Function(String text) onNotice;

  @override
  State<Composer> createState() => _ComposerState();
}

class _ComposerState extends State<Composer> {
  final _text = TextEditingController();
  final _focus = FocusNode();
  bool _noteMode = false;
  String _englishSource = '';
  bool _suggesting = false;
  bool _replying = false;
  bool _attaching = false;
  bool _detecting = false;
  String _detectNote = '';

  bool get _noting => _noteMode || widget.notesOnly;
  List<Json> get _replies => asJsonList(widget.canned['replies']);
  String get _agentName => str(widget.canned['agentName']).isEmpty ? 'Support' : str(widget.canned['agentName']);

  @override
  void initState() {
    super.initState();
    widget.controller._startNote = () {
      setState(() => _noteMode = true);
      _focus.requestFocus();
    };
    _text.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _text.dispose();
    _focus.dispose();
    super.dispose();
  }

  int get _caret {
    final at = _text.selection.baseOffset;
    return at < 0 || at > _text.text.length ? _text.text.length : at;
  }

  /// "#gre" typed at the caret (at the start or after a space).
  ({String filter, int start})? get _hash {
    if (_noting) return null;
    final caret = _caret;
    final m = RegExp(r'(^|\s)#([^\s#]*)$').firstMatch(_text.text.substring(0, caret));
    if (m == null) return null;
    final filter = m.group(2)!;
    return (filter: filter.toLowerCase(), start: caret - filter.length - 1);
  }

  void _setText(String value) {
    _text.value = TextEditingValue(text: value, selection: TextSelection.collapsed(offset: value.length));
  }

  void _insert(String insert, {int? from, int? to}) {
    final caret = _caret;
    final a = from ?? caret;
    final b = to ?? caret;
    final next = _text.text.substring(0, a) + insert + _text.text.substring(b);
    _text.value = TextEditingValue(text: next, selection: TextSelection.collapsed(offset: a + insert.length));
    _focus.requestFocus();
  }

  void _pickReply(Json reply) {
    final text = str(reply['text']).replaceAll('{agentName}', _agentName);
    if (!widget.notesOnly) setState(() => _noteMode = false);
    final hash = _hash;
    if (hash != null) {
      _insert(text, from: hash.start, to: _caret);
    } else if (_text.text.trim().isEmpty) {
      _setText(text);
      _focus.requestFocus();
    } else {
      _insert(text);
    }
  }

  Future<void> _submit() async {
    final text = _text.text.trim();
    if (text.isEmpty || widget.busy) return;
    final ok = _noting ? await widget.onNote(text) : await widget.onSend(text, _englishSource.isEmpty ? null : _englishSource);
    if (ok && mounted) {
      _text.clear();
      setState(() => _englishSource = '');
    }
  }

  Future<void> _suggest() async {
    setState(() => _suggesting = true);
    final text = await widget.onSuggest();
    if (!mounted) return;
    setState(() => _suggesting = false);
    if (text.isNotEmpty) {
      setState(() => _noteMode = false);
      _setText(text);
      _focus.requestFocus();
    }
  }

  Future<void> _translate() async {
    final text = _text.text.trim();
    if (text.isEmpty || _replying || widget.language == null) return;
    setState(() => _replying = true);
    widget.onNotice('');
    final res = await widget.onTranslateReply(text);
    if (!mounted) return;
    setState(() => _replying = false);
    if (res['ok'] != true) {
      widget.onNotice(res['status'] == 429 ? 'Too many translations, wait a moment' : 'Translation unavailable right now');
      return;
    }
    setState(() => _englishSource = text);
    _setText(str(res['text']));
  }

  Future<void> _detect() async {
    if (_detecting) return;
    setState(() {
      _detecting = true;
      _detectNote = '';
    });
    final res = await widget.onDetect();
    if (!mounted) return;
    const notes = {
      'english': 'This chat looks English.',
      'cap': 'AI daily limit reached.',
      'failed': 'Could not detect. Try again.',
      'busy': 'Try again in a moment.',
      'no_text': 'Not enough text yet.',
    };
    setState(() {
      _detecting = false;
      if (res['language'] == null) _detectNote = notes[res['reason']] ?? notes['failed']!;
    });
  }

  Future<void> _attach() async {
    final List<PlatformFile> picked;
    try {
      picked = await FilePicker.pickFiles(type: FileType.custom, allowedExtensions: _extensions);
    } catch (_) {
      widget.onNotice('Could not open your files.');
      return;
    }
    if (picked.isEmpty) return;
    final file = picked.first;
    final extension = file.name.split('.').last.toLowerCase();
    if (!_extensions.contains(extension)) return widget.onNotice('Only PDF, JPG or PNG files can be sent.');
    int? size;
    try {
      size = await file.length();
    } catch (_) {}
    if (size != null && size > _maxFileBytes) return widget.onNotice('That file is over 10 MB.');
    if (size == 0) return widget.onNotice('That file is empty.');
    widget.onNotice('');
    setState(() => _attaching = true);
    await widget.onAttach(file);
    if (mounted) setState(() => _attaching = false);
  }

  void _showReplies() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (context) => _SavedReplies(replies: _replies, agentName: _agentName, onPick: (r) {
        Navigator.pop(context);
        _pickReply(r);
      }),
    );
  }

  void _showEmoji() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (context) => Padding(
        padding: const EdgeInsets.fromLTRB(12, 0, 12, 24),
        child: Wrap(
          children: [
            for (final e in _emojis)
              InkWell(
                onTap: () {
                  Navigator.pop(context);
                  _insert(e);
                },
                child: Padding(padding: const EdgeInsets.all(10), child: Text(e, style: const TextStyle(fontSize: 26))),
              ),
          ],
        ),
      ),
    );
  }

  void _chooseMode() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              enabled: !widget.notesOnly,
              selected: !_noting,
              leading: const Icon(Icons.chat_bubble_outline),
              title: const Text('Message'),
              subtitle: const Text('Visible to the patient'),
              onTap: () {
                Navigator.pop(context);
                setState(() => _noteMode = false);
              },
            ),
            ListTile(
              selected: _noting,
              leading: const Icon(Icons.sticky_note_2_outlined),
              title: const Text('Internal note'),
              subtitle: const Text('Only your team sees this'),
              onTap: () {
                Navigator.pop(context);
                setState(() => _noteMode = true);
              },
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final c = widget.conversation;
    final language = widget.language;
    final hash = _hash;
    final shown = hash == null
        ? const <Json>[]
        : _replies.where((r) => hash.filter.isEmpty || '${r['title']} ${r['text']}'.toLowerCase().contains(hash.filter)).toList();
    var placeholder = 'Enter message';
    if (_noting) {
      placeholder = widget.heldByOther
          ? '${str(asJson(c['assignee'])['name'])} is handling this chat. Add a note for your team…'
          : 'Write a note for your team…';
    }
    final small = Theme.of(context).textTheme.bodySmall;

    return Material(
      elevation: 3,
      color: _noting ? Color.alphaBlend(Colors.amber.withValues(alpha: 0.10), colors.surface) : colors.surface,
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(8, 6, 8, 6),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (hash != null && _replies.isNotEmpty)
                ConstrainedBox(
                  constraints: const BoxConstraints(maxHeight: 180),
                  child: shown.isEmpty
                      ? Padding(padding: const EdgeInsets.all(8), child: Text('No saved reply matches “${hash.filter}”', style: small))
                      : ListView(
                          shrinkWrap: true,
                          children: [
                            for (final r in shown)
                              ListTile(
                                dense: true,
                                title: Text(str(r['title'])),
                                subtitle: Text(str(r['text']).replaceAll('{agentName}', _agentName), maxLines: 2, overflow: TextOverflow.ellipsis),
                                onTap: () => _pickReply(r),
                              ),
                          ],
                        ),
                ),
              if (!_noting && _englishSource.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                  child: Row(
                    children: [
                      Expanded(child: Text('Your English: $_englishSource', style: small, maxLines: 2, overflow: TextOverflow.ellipsis)),
                      TextButton(
                        onPressed: () {
                          final source = _englishSource;
                          setState(() => _englishSource = '');
                          _setText(source);
                        },
                        child: const Text('Undo translation'),
                      ),
                    ],
                  ),
                ),
              if (language == null && widget.canDetect && !widget.closed)
                Row(
                  children: [
                    Text(_detectNote.isEmpty ? 'Language not detected' : _detectNote, style: small),
                    TextButton(onPressed: _detecting ? null : _detect, child: Text(_detecting ? 'Detecting…' : 'Detect language')),
                  ],
                ),
              if (language != null)
                Row(
                  children: [
                    SegmentedButton<String>(
                      showSelectedIcon: false,
                      style: const ButtonStyle(visualDensity: VisualDensity.compact),
                      segments: const [
                        ButtonSegment(value: 'original', label: Text('Original')),
                        ButtonSegment(value: 'en', label: Text('English')),
                      ],
                      selected: {widget.view},
                      onSelectionChanged: (s) => widget.onChooseView(s.first),
                    ),
                    if (widget.translating) ...[const SizedBox(width: 8), Text('Translating…', style: small)],
                    const Spacer(),
                    if (!_noting && !widget.closed)
                      TextButton.icon(
                        icon: const Icon(Icons.translate, size: 18),
                        label: Text(_replying ? 'Translating…' : 'To ${str(language['name'])}'),
                        onPressed: _replying || widget.busy || _text.text.trim().isEmpty || _englishSource.isNotEmpty ? null : _translate,
                      ),
                  ],
                ),
              Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Expanded(
                    child: TextField(
                      controller: _text,
                      focusNode: _focus,
                      minLines: 1,
                      maxLines: 6,
                      maxLength: 2000,
                      textCapitalization: TextCapitalization.sentences,
                      decoration: InputDecoration(
                        hintText: placeholder,
                        counterText: '',
                        isDense: true,
                        border: const OutlineInputBorder(),
                      ),
                      onChanged: (v) {
                        if (!_noting && widget.mine && v.isNotEmpty) widget.onTyping();
                      },
                    ),
                  ),
                  const SizedBox(width: 6),
                  FilledButton(
                    onPressed: widget.busy || _text.text.trim().isEmpty ? null : _submit,
                    child: Text(_noting ? 'Save note' : 'Send'),
                  ),
                ],
              ),
              Row(
                children: [
                  TextButton.icon(
                    onPressed: _chooseMode,
                    icon: Icon(_noting ? Icons.sticky_note_2_outlined : Icons.chat_bubble_outline, size: 18),
                    label: Text(_noting ? 'Note' : 'Message'),
                  ),
                  const Spacer(),
                  IconButton(
                    tooltip: 'Saved replies (type # in the box)',
                    icon: const Icon(Icons.tag),
                    onPressed: widget.notesOnly ? null : _showReplies,
                  ),
                  IconButton(
                    tooltip: 'Suggest a reply with AI',
                    icon: _suggesting
                        ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                        : const Icon(Icons.auto_fix_high),
                    onPressed: _suggesting || widget.busy || widget.closed ? null : _suggest,
                  ),
                  IconButton(tooltip: 'Emoji', icon: const Icon(Icons.emoji_emotions_outlined), onPressed: _showEmoji),
                  IconButton(
                    tooltip: 'Attach a file (PDF, JPG or PNG, up to 10 MB)',
                    icon: _attaching
                        ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                        : const Icon(Icons.attach_file),
                    onPressed: widget.notesOnly || widget.busy || _attaching ? null : _attach,
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SavedReplies extends StatelessWidget {
  const _SavedReplies({required this.replies, required this.agentName, required this.onPick});

  final List<Json> replies;
  final String agentName;
  final void Function(Json reply) onPick;

  @override
  Widget build(BuildContext context) {
    if (replies.isEmpty) {
      return const Padding(
        padding: EdgeInsets.fromLTRB(24, 0, 24, 32),
        child: ListTile(title: Text('No saved replies yet'), subtitle: Text('A Super Admin adds them in AI agent settings.')),
      );
    }
    return DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.6,
      maxChildSize: 0.9,
      builder: (context, scroll) => ListView(
        controller: scroll,
        children: [
          for (final r in replies)
            ListTile(
              title: Text(str(r['title'])),
              subtitle: Text(str(r['text']).replaceAll('{agentName}', agentName)),
              onTap: () => onPick(r),
            ),
        ],
      ),
    );
  }
}
