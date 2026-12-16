import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../core/alerts.dart';
import '../core/auth.dart';
import '../core/config.dart';
import '../core/push.dart';
import '../livechat/hub.dart';
import '../livechat/texts.dart';
import 'widgets.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  bool? _permission;

  @override
  void initState() {
    super.initState();
    Alerts.enabled().then((v) {
      if (mounted) setState(() => _permission = v);
    });
  }

  Future<void> _change(void Function(AlertPrefs p) edit) async {
    final hub = context.read<LiveChatHub>();
    final push = context.read<PushService>();
    setState(() => edit(hub.prefs));
    await hub.prefs.save();
    await push.register(hub.prefs);
  }

  Future<void> _askPermission() async {
    final ok = await Alerts.requestPermission();
    final enabled = await Alerts.enabled();
    if (!mounted) return;
    setState(() => _permission = enabled);
    if (!ok && !enabled) showSnack(context, 'Turn on notifications for HCC Live Chat in your phone settings.');
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthService>();
    final hub = context.watch<LiveChatHub>();
    final push = context.read<PushService>();
    final prefs = hub.prefs;
    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: ListView(
        children: [
          ListTile(
            leading: const Icon(Icons.account_circle_outlined),
            title: Text(auth.name.isEmpty ? auth.email : auth.name),
            subtitle: Text('${auth.email} · ${auth.superadmin ? 'Super Admin' : 'Admin'}'),
          ),
          ListTile(
            leading: Icon(Icons.circle, size: 14, color: hub.status == 'live' ? Colors.green : Colors.orange),
            title: Text('Live chat: ${statusLabels[hub.status] ?? hub.status}'),
            subtitle: Text('Server: ${Uri.parse(AppConfig.apiBase).host}'),
          ),
          const Divider(),
          const ListTile(title: Text('Alerts on this phone'), dense: true),
          if (_permission == false)
            ListTile(
              leading: const Icon(Icons.notifications_off_outlined),
              title: const Text('Notifications are off for this app'),
              trailing: TextButton(onPressed: _askPermission, child: const Text('Turn on')),
            ),
          if (!push.available)
            const ListTile(
              leading: Icon(Icons.info_outline),
              title: Text('Alerts work only while the app is open'),
              subtitle: Text('This build has no Firebase setup, so it cannot be woken up when closed.'),
            ),
          SwitchListTile(
            title: const Text('A patient is waiting for an agent'),
            value: prefs.queue,
            onChanged: (v) => _change((p) => p.queue = v),
          ),
          SwitchListTile(
            title: const Text('New message in an agent chat'),
            subtitle: const Text('Your chats, and chats nobody has taken yet'),
            value: prefs.messages,
            onChanged: (v) => _change((p) => p.messages = v),
          ),
          SwitchListTile(
            title: const Text('A patient started a chat with the AI'),
            value: prefs.newChat,
            onChanged: (v) => _change((p) => p.newChat = v),
          ),
          SwitchListTile(
            title: const Text('Every message in AI chats'),
            subtitle: const Text('Can be a lot of alerts'),
            value: prefs.aiMessages,
            onChanged: (v) => _change((p) => p.aiMessages = v),
          ),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.logout),
            title: const Text('Sign out'),
            subtitle: const Text('This phone stops getting your live chat alerts'),
            onTap: () async {
              final yes = await showDialog<bool>(
                context: context,
                builder: (context) => AlertDialog(
                  title: const Text('Sign out?'),
                  content: const Text('This phone stops getting your live chat alerts.'),
                  actions: [
                    TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
                    FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Sign out')),
                  ],
                ),
              );
              if (yes == true) await auth.signOut();
            },
          ),
        ],
      ),
    );
  }
}
