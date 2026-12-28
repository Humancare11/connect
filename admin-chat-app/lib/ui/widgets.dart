import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../livechat/hub.dart';
import '../livechat/texts.dart';
import 'theme.dart';

class Avatar extends StatelessWidget {
  const Avatar({super.key, required this.label, this.kind = 'patient', this.size = 40, this.online});

  final String label;
  final String kind; // patient | anon | ai | me
  final double size;
  final bool? online;

  @override
  Widget build(BuildContext context) {
    final dark = context.dark;
    final (bg, ink) = switch (kind) {
      'ai' => (context.aiBubble, context.aiInk),
      'me' => (dark ? const Color(0xFF7E9A2F) : const Color(0xFFCFE3A0), dark ? const Color(0xFF12190A) : const Color(0xFF2F4410)),
      'anon' => (dark ? const Color(0xFF6B3D7D) : const Color(0xFFE6D3F0), dark ? const Color(0xFFF1DFF7) : const Color(0xFF4B2760)),
      _ => (dark ? const Color(0xFFB8890B) : const Color(0xFFF3D27A), dark ? const Color(0xFF1B1303) : const Color(0xFF4A3400)),
    };
    final circle = Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: BoxDecoration(color: bg, shape: BoxShape.circle),
      child: Text(label, style: TextStyle(color: ink, fontWeight: FontWeight.w600, fontSize: size * 0.36)),
    );
    if (online == null) return circle;
    return Stack(
      children: [
        circle,
        Positioned(
          right: 0,
          bottom: 0,
          child: Container(
            width: size * 0.28,
            height: size * 0.28,
            decoration: BoxDecoration(
              color: online! ? okColor : Colors.grey,
              shape: BoxShape.circle,
              border: Border.all(color: Theme.of(context).colorScheme.surface, width: 2),
            ),
          ),
        ),
      ],
    );
  }
}

/// A strip under the app bar while the live connection is not up.
class ConnectionBanner extends StatelessWidget {
  const ConnectionBanner({super.key});

  @override
  Widget build(BuildContext context) {
    final status = context.select<LiveChatHub, String>((h) => h.status);
    if (status == 'live') return const SizedBox.shrink();
    final bad = status == 'denied' || status == 'off';
    return Material(
      color: bad ? context.colors.errorContainer : context.colors.secondaryContainer,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
        child: Row(
          children: [
            if (!bad) const SizedBox(width: 14, height: 14, child: CircularProgressIndicator(strokeWidth: 2)),
            if (bad) const Icon(Icons.error_outline, size: 18),
            const SizedBox(width: 10),
            Expanded(child: Text(statusLabels[status] ?? status)),
          ],
        ),
      ),
    );
  }
}

void showSnack(BuildContext context, String text) {
  ScaffoldMessenger.maybeOf(context)
    ?..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(text)));
}
