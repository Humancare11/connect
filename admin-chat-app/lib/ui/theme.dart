import 'package:material_ui/material_ui.dart';

// Colours of the web admin live chat (livechat-ui.css).
const accent = Color(0xFF2563EB);
const aiColor = Color(0xFF6D4AE0);
const warnColor = Color(0xFFB45309);
const okColor = Color(0xFF15A34A);
const urgentColor = Color(0xFFDC2626);

ThemeData buildTheme(Brightness brightness) {
  final scheme = ColorScheme.fromSeed(seedColor: accent, brightness: brightness);
  return ThemeData(
    colorScheme: scheme,
    useMaterial3: true,
    inputDecorationTheme: const InputDecorationTheme(border: OutlineInputBorder()),
  );
}

extension Shades on BuildContext {
  ColorScheme get colors => Theme.of(this).colorScheme;
  bool get dark => Theme.of(this).brightness == Brightness.dark;
  Color get bubble => dark ? const Color(0xFF1A2F5C) : const Color(0xFFDBE7FF);
  Color get bubbleInk => dark ? const Color(0xFFEAF0FF) : const Color(0xFF10264F);
  Color get aiBubble => dark ? const Color(0xFF2A2150) : const Color(0xFFEEE9FD);
  Color get aiInk => dark ? const Color(0xFFECE6FF) : const Color(0xFF3D2A8F);
  Color get noteBg => dark ? const Color(0xFF1D1810) : const Color(0xFFFFF8EA);
  Color get noteInk => dark ? const Color(0xFFF6DCA4) : const Color(0xFF6B4300);
  Color get muted => dark ? const Color(0xFF9B9BA4) : const Color(0xFF5D6475);
}
