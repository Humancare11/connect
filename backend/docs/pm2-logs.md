# PM2 logs: timestamps and rotation

Documentation only. Nothing here is run by the repository; apply it on the server
by hand, outside calling hours.

## Timestamps on every line

`ecosystem.config.js` already sets

```js
log_date_format: "YYYY-MM-DD HH:mm:ss.SSS Z",
```

so each line of the out and error log starts with date, time and UTC offset. PM2
reads this only when the process is created, so an already running process keeps
the old (timestamp-less) format until it is recreated:

```bash
# production (process name from ecosystem.config.js)
pm2 delete humancareconnect-backend
pm2 start ecosystem.config.js --only humancareconnect-backend
pm2 save

# UAT: the process is called connect-uat-backend and was not necessarily started
# from the ecosystem file. Only if its log lines have no date, recreate it with
# the same script and add the date format:
pm2 describe connect-uat-backend          # note "script path" and "exec cwd"
pm2 restart connect-uat-backend --time --kill-timeout 12000 --update-env
pm2 save
```

Both are a hard restart for a few seconds: do it outside calling hours.

Check: `pm2 logs humancareconnect-backend --lines 5 --nostream` shows
`2026-12-05 01:23:45.678 +05:30: ...` at the start of each line.

(`pm2 restart` is not enough: it keeps the old definition. That is what
`pm2 describe humancareconnect-backend` lists under "log date format" if unsure.)

## Rotation (pm2-logrotate)

Without rotation the log files grow without limit. Install the module once; it
applies to every PM2 process of that user.

```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 20M          # rotate when a file reaches 20 MB
pm2 set pm2-logrotate:retain 14             # keep 14 rotated files per log
pm2 set pm2-logrotate:compress true         # gzip rotated files
pm2 set pm2-logrotate:dateFormat YYYY-MM-DD_HH-mm-ss
pm2 set pm2-logrotate:workerInterval 30     # check every 30 s
pm2 set pm2-logrotate:rotateInterval '0 0 * * *'   # and always at midnight
pm2 save
```

Check: `pm2 conf pm2-logrotate` lists the values; `pm2 ls` shows the module as
"online". The rotated files sit next to the logs (`~/.pm2/logs/`).

Sizing: the backend prints one multi-line block per direct-room event, so a busy
day is tens of MB. 20 MB x 14 files per log (compressed) is well under 1 GB.

Remove again: `pm2 uninstall pm2-logrotate`.

## Looking for an incident afterwards

Rotated files are `<name>-out__<date>.log.gz`. Search them with
`zgrep -h "not_in_room" ~/.pm2/logs/humancareconnect-backend-out__2026-12-04*.gz`.
A refused join (direct or appointment) is logged as one line:
`[join-refused] kind=direct room=a9ff8e5d role=guest socket=<id> reason=pin_required`.
Only the first 8 characters of the room id are printed, never a PIN, token,
guest id or full id. Count them: `grep -c "\[join-refused\]" ~/.pm2/logs/<name>-out.log`.

## Why the shutdown timeout matters here

`kill_timeout: 12000` is longer than the 10 s after which the graceful shutdown
forces its own exit (`utils/gracefulShutdown.js`). If the log shows
`[shutdown] Graceful shutdown timed out while <step>`, the step names what was
still open.
