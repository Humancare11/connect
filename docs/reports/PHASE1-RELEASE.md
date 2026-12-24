# Phase 1 release (release/phase1-dec7)

Contents on top of fix/direct-leave-timer-and-wording (695f5e8e):
1. A5 masked `[join-refused]` log line (backend, log only) + A3 PM2 log doc.
2. 1c fast recovery after a network change (web only), behind `VITE_RTC_FAST_RECONNECT`.
3. Integration tests (forced reconnect while the server holds the old socket) and real-browser scenarios 8, 8b, 8c, 8d.

## Deploy order
1. Backend (UAT first): `git switch --detach <release commit>`, `pm2 restart connect-uat-backend --kill-timeout 12000`, `pm2 save`. Check: `grep -c "\[join-refused\]" ~/.pm2/logs/connect-uat-backend-out.log`.
2. Logrotate commands from `backend/docs/pm2-logs.md` (any time).
3. Web: build with `VITE_RTC_FAST_RECONNECT=1` (UAT) in `.env.uat`. Production: the flag is unset in `.env.production`, so recovery stays OFF until it is added there and the web is rebuilt.

## Rollback
- Web: put the previous web root back (same backup as DEPLOY-UAT-LEAVE-TIMER.md). Soft: rebuild with the flag unset or `0`.
- Backend: `git switch --detach 695f5e8e`, `pm2 restart ... --kill-timeout 12000`, `pm2 save`.
- Logrotate: `pm2 uninstall pm2-logrotate`.

## Manual UAT check of a real network change (needs two devices)
1. Start a direct call, video both ways.
2. On the phone switch WiFi -> mobile data (or turn WiFi off with data on). Note the time.
3. Video should be back within about 10 s; audio of the other side should not stop for longer than the switch itself.
4. Repeat WiFi back on (mobile -> WiFi) and LAN cable out -> WiFi.
5. Look in the browser console for `[network-recovery] start`, `socket_dead` or `done_without_restart`, `ice_restart`.
Flag off: expect the old behaviour (30-40 s).
