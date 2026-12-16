# HCC Live Chat (admin app)

An Android app for admins that works like the live chat page in the admin dashboard. You can see visitors, take chats, reply, add notes, send files and hand chats back to the AI. It also alerts you on your phone when a patient starts a chat, joins the Queue or sends a message.

It talks to the same backend as the web admin, so nothing changes on the web.

## Build a test APK

You need Flutter 3.50 or newer and the Android SDK.

```
cd admin-chat-app
flutter pub get
flutter build apk --debug
```

The APK is at `build/app/outputs/flutter-apk/app-debug.apk`. It talks to production (`https://humancareconnect.co`). For UAT add `--dart-define=API_BASE=https://uat.humancareconnect.co`.

## Phone alerts when the app is closed

Alerts while the app is open work without any setup. Alerts while the app is closed come through Firebase:

1. In the Firebase project, add an Android app with the package name `com.humancareconnect.admin`.
2. Download its `google-services.json` and put it at `android/app/google-services.json`. It is git-ignored, so never commit it.
3. The backend needs the Firebase Admin settings it already uses for the patient app, and `LIVECHAT_ENABLED=true`.

Without the file, the app still builds and works, but alerts only arrive while it is open.

## Voice alerts

The same spoken alerts as the web, always on: "New visitor", "New chat form submitted", "AI chat started" and "Patient wants a live agent". While the app is open it speaks them itself. In the background or when closed the server sends them through Firebase, so that needs the Firebase setup below and the backend change deployed.

After an admin signs in once on a phone, the phone keeps the voice alerts even after signing out or when the session ends. A signed-out phone gets only the voice, with no patient names and no chat alerts.

## Notes

- The app signs in with the admin email and password, like the web.
- After 30 minutes without use the session ends, as on the web, and you sign in again.
- About a minute after the app goes to the background it disconnects, like closing the tab. Your chats go back to the Queue after the usual grace period.
- Release builds are signed with the debug key and are for testing only.
