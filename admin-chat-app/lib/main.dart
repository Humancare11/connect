import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'core/alerts.dart';
import 'core/api_client.dart';
import 'core/auth.dart';
import 'core/push.dart';
import 'livechat/hub.dart';
import 'ui/chat_screen.dart';
import 'ui/home_screen.dart';
import 'ui/login_screen.dart';
import 'ui/theme.dart';

final navigatorKey = GlobalKey<NavigatorState>();

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final api = ApiClient();
  final auth = AuthService(api);
  final hub = LiveChatHub(api);
  final push = PushService(api)..appConnected = () => hub.status == 'live' && hub.inFront;
  hub.prefs = await AlertPrefs.load();
  hub.pushAvailable = () => push.available && push.registered;
  await Alerts.init();
  await hub.speaker.init();
  await push.init();
  auth.beforeSignOut = () async {
    await push.keepVoiceOnly();
    hub.stop();
  };
  runApp(
    MultiProvider(
      providers: [
        Provider.value(value: api),
        Provider.value(value: push),
        ChangeNotifierProvider.value(value: auth),
        ChangeNotifierProvider.value(value: hub),
      ],
      child: const AdminChatApp(),
    ),
  );
  unawaited(auth.init());
}

class AdminChatApp extends StatefulWidget {
  const AdminChatApp({super.key});

  @override
  State<AdminChatApp> createState() => _AdminChatAppState();
}

class _AdminChatAppState extends State<AdminChatApp> with WidgetsBindingObserver {
  late final AuthService auth = context.read<AuthService>();
  late final LiveChatHub hub = context.read<LiveChatHub>();
  late final PushService push = context.read<PushService>();
  StreamSubscription<Map<String, String>>? _opens;
  Timer? _backgroundTimer;
  AuthState _seen = AuthState.loading;

  // In the background the app stays online for a short while (switching to
  // another app, picking a file), then goes offline like a closed admin tab.
  // Alerts keep coming through Firebase.
  static const _backgroundGrace = Duration(seconds: 60);

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    auth.addListener(_onAuth);
    _opens = Alerts.opens.stream.listen((_) => _openPending());
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    auth.removeListener(_onAuth);
    _opens?.cancel();
    _backgroundTimer?.cancel();
    super.dispose();
  }

  void _onAuth() {
    if (auth.state == _seen) return;
    _seen = auth.state;
    if (auth.state == AuthState.signedIn) {
      hub.start(auth.userId);
      push.register(hub.prefs);
      WidgetsBinding.instance.addPostFrameCallback((_) => _openPending());
    } else if (auth.state == AuthState.signedOut) {
      hub.stop();
      navigatorKey.currentState?.popUntil((r) => r.isFirst);
    }
  }

  /// Opens the chat of a tapped alert once signed in.
  void _openPending() {
    final target = Alerts.pendingOpen;
    final nav = navigatorKey.currentState;
    if (target == null || nav == null || auth.state != AuthState.signedIn) return;
    Alerts.pendingOpen = null;
    nav.popUntil((r) => r.isFirst);
    nav.push(MaterialPageRoute(builder: (_) => ChatScreen(conversationId: target['conversationId']!)));
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    hub.inFront = state == AppLifecycleState.resumed;
    if (state == AppLifecycleState.resumed) {
      _backgroundTimer?.cancel();
      _backgroundTimer = null;
      if (auth.state == AuthState.signedIn) {
        if (!hub.running) {
          hub.start(auth.userId);
        } else {
          hub.wake();
        }
        hub.refreshUnread();
      }
    } else if (state == AppLifecycleState.paused || state == AppLifecycleState.hidden) {
      _backgroundTimer ??= Timer(_backgroundGrace, () {
        _backgroundTimer = null;
        hub.stop();
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = context.select<AuthService, AuthState>((a) => a.state);
    return MaterialApp(
      title: 'HCC Live Chat',
      navigatorKey: navigatorKey,
      debugShowCheckedModeBanner: false,
      theme: buildTheme(Brightness.light),
      darkTheme: buildTheme(Brightness.dark),
      home: switch (state) {
        AuthState.loading => const Scaffold(body: Center(child: CircularProgressIndicator())),
        AuthState.signedOut => const LoginScreen(),
        AuthState.signedIn => const HomeScreen(),
      },
    );
  }
}
