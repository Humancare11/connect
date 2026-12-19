# Phase 2 release notes (feat/call-resilience-2)

Not yet tested end to end. Every flag below is OFF when unset.

## Flags
Web (build time, UAT in `frontend/.env.uat`):
`VITE_RTC_PRECALL_BLOCK`, `VITE_RTC_GLARE_FIX`, `VITE_RTC_STATS_GATE`, `VITE_RTC_RETRY_REJOIN`,
`VITE_RTC_MEDIA_HEALTH`, `VITE_RTC_RESTART_NOTICE`, `VITE_RTC_ADAPTIVE_VIDEO`, `VITE_RTC_VIDEO_PAUSE`

Server (backend env file, restart needed):
`RTC_FIRST_JOIN_FIX`, `CALL_REPORT_PROBLEMS_V2`, `RTC_RESTART_NOTICE`

## Deploy order
WEB FIRST, then backend.

The new backend turns off Socket.IO connection state recovery, so the web that registers again after a
reconnect must already be live.

## Shutdown timing (important)
PM2 must wait longer than the shutdown takes, or it kills the process mid-way (its default is 1.6 s):
announce 0.3 s, then HTTP connections cut after 4 s, forced exit at 10 s, `kill_timeout` 12000 ms.

- Production: `backend/ecosystem.config.js` already sets `kill_timeout: 12000`. PM2 keeps old settings
  until the process is deleted: `pm2 delete humancareconnect-backend && pm2 start ecosystem.config.js && pm2 save`
- UAT (not started from that file): `pm2 restart connect-uat-backend --kill-timeout 12000 && pm2 save`
- Check: `pm2 describe <name>` shows the kill timeout.

The notice is sent by the process that is shutting down, so the first restart that deploys it shows none.
