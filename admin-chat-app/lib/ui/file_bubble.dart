import 'package:material_ui/material_ui.dart';

import '../livechat/texts.dart';

/// A file in the chat (the web's FileBubble.jsx): a picture shows a thumbnail;
/// a PDF shows a card. Open and Download ask the server for a short link.
class FileBubble extends StatefulWidget {
  const FileBubble({super.key, required this.file, required this.getUrl, required this.onOpen, required this.onDownload});

  final Json file;
  final Future<String> Function(Json file, String purpose) getUrl;
  final void Function(Json file) onOpen;
  final void Function(Json file) onDownload;

  @override
  State<FileBubble> createState() => _FileBubbleState();
}

// Short links last 5 minutes; keep thumbnails' links for 4.
final _previewCache = <String, (String, DateTime)>{};

class _FileBubbleState extends State<FileBubble> {
  String _src = '';
  bool _failed = false;
  bool _retried = false;

  String get _id => str(widget.file['id']);
  String get _mime => str(widget.file['mime']);
  bool get _image => _id.isNotEmpty && (_mime == 'image/jpeg' || _mime == 'image/png');

  @override
  void initState() {
    super.initState();
    if (_image) _loadPreview();
  }

  Future<void> _loadPreview({bool fresh = false}) async {
    final cached = _previewCache[_id];
    if (!fresh && cached != null && DateTime.now().isBefore(cached.$2)) {
      _src = cached.$1;
      return;
    }
    try {
      final url = await widget.getUrl(widget.file, 'preview');
      _previewCache[_id] = (url, DateTime.now().add(const Duration(minutes: 4)));
      if (mounted) setState(() => _src = url);
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    }
  }

  void _imageError() {
    _previewCache.remove(_id);
    if (_retried) {
      if (mounted) setState(() => _failed = true);
      return;
    }
    _retried = true;
    _src = '';
    _loadPreview(fresh: true);
  }

  @override
  Widget build(BuildContext context) {
    final kind = _mime == 'application/pdf' ? 'PDF' : (_mime.startsWith('image/') ? 'Image' : 'File');
    final meta = '$kind · ${sizeOf(widget.file['size'] as num?)}';
    final buttons = _id.isEmpty
        ? const SizedBox.shrink()
        : Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextButton(onPressed: () => widget.onOpen(widget.file), child: const Text('Open')),
              TextButton(onPressed: () => widget.onDownload(widget.file), child: const Text('Download')),
            ],
          );
    if (_image && !_failed) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          GestureDetector(
            onTap: () => widget.onOpen(widget.file),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: SizedBox(
                width: 200,
                height: 150,
                child: _src.isEmpty
                    ? Container(color: Colors.black12)
                    : Image.network(
                        _src,
                        fit: BoxFit.cover,
                        errorBuilder: (context, error, stack) {
                          WidgetsBinding.instance.addPostFrameCallback((_) => _imageError());
                          return Container(color: Colors.black12);
                        },
                      ),
              ),
            ),
          ),
          const SizedBox(height: 4),
          Text(str(widget.file['name']), maxLines: 1, overflow: TextOverflow.ellipsis),
          Text(meta, style: Theme.of(context).textTheme.bodySmall),
          buttons,
        ],
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(_mime == 'application/pdf' ? Icons.picture_as_pdf_outlined : Icons.insert_drive_file_outlined),
            const SizedBox(width: 8),
            Flexible(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(str(widget.file['name']).isEmpty ? 'File' : str(widget.file['name']), maxLines: 2, overflow: TextOverflow.ellipsis),
                  Text(meta, style: Theme.of(context).textTheme.bodySmall),
                ],
              ),
            ),
          ],
        ),
        buttons,
      ],
    );
  }
}
