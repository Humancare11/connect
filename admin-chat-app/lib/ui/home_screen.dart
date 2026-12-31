import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../livechat/hub.dart';
import 'chat_list_screen.dart';
import 'settings_screen.dart';
import 'visitors_screen.dart';
import 'widgets.dart';

/// Live agent chats | AI chats | Real-time visitors | Settings, like the web's Live Chat tabs.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _tab = 0;
  StreamSubscription<String>? _toasts;

  @override
  void initState() {
    super.initState();
    _toasts = context.read<LiveChatHub>().toasts.listen((text) {
      if (mounted) showSnack(context, text);
    });
  }

  @override
  void dispose() {
    _toasts?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final hub = context.watch<LiveChatHub>();
    Widget badge(int n, IconData icon) => Badge(
      isLabelVisible: n > 0,
      label: Text(n > 99 ? '99+' : '$n'),
      child: Icon(icon),
    );
    return Scaffold(
      body: IndexedStack(
        index: _tab,
        children: const [
          ChatListScreen(view: 'live'),
          ChatListScreen(view: 'ai'),
          VisitorsScreen(),
          SettingsScreen(),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (i) => setState(() => _tab = i),
        destinations: [
          NavigationDestination(icon: badge(hub.unreadLive, Icons.support_agent_outlined), label: 'Live chats'),
          NavigationDestination(icon: badge(hub.unreadAi, Icons.smart_toy_outlined), label: 'AI chats'),
          NavigationDestination(
            icon: Badge(
              isLabelVisible: hub.visitors.isNotEmpty,
              label: Text('${hub.visitors.length}'),
              backgroundColor: Theme.of(context).colorScheme.secondary,
              child: const Icon(Icons.people_outline),
            ),
            label: 'Visitors',
          ),
          const NavigationDestination(icon: Icon(Icons.settings_outlined), label: 'Settings'),
        ],
      ),
    );
  }
}
