# Deploy runbook: video call steps 13-16

Steps: 16 (backend listens on `127.0.0.1`), 13 (optional Cloudflare TURN), 14 (pre-call check), 15 (lower video on a weak network; off unless `VITE_RTC_ADAPTIVE_VIDEO=true`).

No database migration. No `package.json` or lockfile change in these steps.

| | UAT | PRODUCTION |
|---|---|---|
| OS / user | Amazon Linux, `ec2-user` | Ubuntu, `ubuntu` |
| Code | `~/connect` | `~/connect`, branch `main` |
| PM2 process | `connect-uat-backend` | `humancareconnect-backend` |
| Web root | `/usr/share/nginx/html` | `/var/www/connect` |
| Web build | on your PC, uploaded as a zip | on the server, `npm run build:prod` |
| nginx files | `/etc/nginx/conf.d/` | `sites-enabled/origin-cloudfront` **and** `sites-enabled/default` |
| CDN | none | CloudFront `E84JWW65B82QH` |

Do UAT first, test it, then production. Run production outside calling hours: the restart drops live sockets.

---

## 0. Before anything: the commits must be on the server's branch

- **UAT: ready.** `origin/uat` has steps 13-16 (pushed 29 Nov 2026, `013b68eb`).
- **PRODUCTION: deployed** 29 Nov 2026, `main` `1c1b4376` (see "Record" below).

Section A5 / B5 checks that the commit really arrived.

---

## Lessons from production (29 Nov 2026)

- **Which env file:** the production backend reads `backend/.env.production` (`NODE_ENV=production`); UAT reads `backend/.env`. Secrets and Cloudflare keys go in that file. Verify them by value **length** only, never by printing them.
- **umask:** do secret-file edits inside a subshell, `( umask 077; ... )`. A plain `umask 077` stayed active in the shell, so the next `npm run build:prod` wrote files nginx could not read and the site returned **403**. Fix: `umask 022 && chmod -R a+rX /var/www/connect`.
- **File ownership:** some files under `/var/www/connect/doctors` belonged to another user, so `rsync` failed. Run `sudo chown -R ubuntu:ubuntu /var/www/connect` before it.
- **Cloudflare keys:** after setting them, check that `generate-ice-servers` returns **201** (B8). Empty or wrong values do not stop the backend: it carries on with coturn only.

## Record: production deploy of `1c1b4376` (29 Nov 2026)

1. Backups (B2).
2. `git pull` (B5).
3. Cloudflare keys copied from UAT to production through a pipe on the PC (PowerShell), with `tr -d '\r'` on the receiving side. Value lengths verified: **32** (key id) and **64** (API token). `generate-ice-servers` returned **201**.
4. `pm2 restart humancareconnect-backend --kill-timeout 12000`.
5. `npm run build:prod`.
6. `sudo chown -R ubuntu:ubuntu /var/www/connect`, then `rsync -a ~/connect/frontend/dist/ /var/www/connect/`, then `umask 022 && chmod -R a+rX /var/www/connect`.
7. CloudFront invalidation `/*`.

---

## A. UAT

### A1. Look first (read only)

```bash
cd ~/connect
git branch --show-current    # expected: uat
git log --oneline -1
git status --short
node -v                      # must be v18 or newer
pm2 list
pm2 jlist | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{for(const p of JSON.parse(s)){const e=p.pm2_env;console.log(p.name,"| cwd:",e.pm_cwd,"| script:",e.pm_exec_path,"| args:",[].concat(e.args||[]).join(" "),"| NODE_ENV:",e.NODE_ENV||"(unset)")}})'
ls -1 backend/.env*
```

The last `pm2` line prints no secrets. UAT reads `backend/.env`. Confirm it with this line: `NODE_ENV=uat` (or args `run start:uat`) would mean `backend/.env.uat`, and `production` would mean `.env.production`.

### A2. Backups

Set `ENV_FILE` to the file found in A1.

```bash
ENV_FILE="$HOME/connect/backend/.env"
B="$HOME/deploy-backup-steps13-16-$(date +%F-%H%M)"
mkdir -p "$B/nginx" && chmod 700 "$B"
OLD=$(git -C ~/connect rev-parse HEAD)
printf 'B=%q\nOLD=%q\nENV_FILE=%q\n' "$B" "$OLD" "$ENV_FILE" > ~/deploy-steps13-16.vars
cp -p "$ENV_FILE" "$B/backend.env"
sudo cp -a /etc/nginx/. "$B/nginx/"
sudo tar -C /usr/share/nginx -czf "$B/web.tar.gz" html
pm2 save && cp ~/.pm2/dump.pm2 "$B/dump.pm2"
cat ~/deploy-steps13-16.vars && ls -l "$B"
```

Every later block starts with `. ~/deploy-steps13-16.vars`, so it works in a new SSH session.

### A3. nginx: proxy to 127.0.0.1 (before the backend change)

Safe on its own: the old backend listens on every interface.

Seen on this server (29 Nov 2026): **4** `proxy_pass http://localhost:5000` lines under `/etc/nginx/conf.d/`, for `uat.` and `uat-api.` (one is the `/socket.io/` one), and node on `0.0.0.0:5000`.

```bash
. ~/deploy-steps13-16.vars
sudo grep -RnE "localhost:5000" /etc/nginx/          # expected: 4 lines, all in conf.d
ss -ltnp | grep ':5000'                              # expected: 0.0.0.0:5000
```

If the first command prints nothing, check what nginx uses with `sudo nginx -T 2>/dev/null | grep -nE "proxy_pass|upstream|:5000"` and skip to A4. Otherwise:

```bash
for f in $(sudo grep -RlE "localhost:5000" /etc/nginx/conf.d/); do sudo sed -i --follow-symlinks -E 's/\blocalhost:5000\b/127.0.0.1:5000/g' "$f"; echo "edited $f"; done
sudo grep -RnE "localhost:5000" /etc/nginx/          # must print nothing
sudo grep -RnE "127\.0\.0\.1:5000" /etc/nginx/       # expected: 4 lines, including the socket.io one
sudo nginx -t && sudo systemctl reload nginx
curl -sS https://uat-api.humancareconnect.co/api/health; echo
```

If a `localhost:5000` line is still listed, it is outside `conf.d` (for example `nginx.conf`): edit that file the same way. If `nginx -t` fails, go to A9 "nginx" and do not reload.

### A4. Backend env: TURN settings, without showing the token

Check that the two settings the backend refuses to start without are there (names only are printed):

```bash
. ~/deploy-steps13-16.vars
for k in RTC_TURN_URLS TURN_STATIC_AUTH_SECRET; do grep -qE "^$k=.+" "$ENV_FILE" && echo "$k ok" || echo "$k MISSING - stop"; done
```

Create a small script. Paste this whole block; nothing in it is secret:

```bash
cat > ~/set-turn-env.sh <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
F="$1"
[ -f "$F" ] || { echo "no such env file: $F"; exit 1; }
read -rp  "TURN_PROVIDER (cloudflare/none) [none]: " PROVIDER
PROVIDER=${PROVIDER:-none}
case "$PROVIDER" in cloudflare|none) ;; *) echo "must be cloudflare or none"; exit 1 ;; esac
read -rp  "CLOUDFLARE_TURN_KEY_ID: " KEY_ID
read -rsp "CLOUDFLARE_TURN_API_TOKEN (typing is hidden): " TOKEN; echo
KEY_ID=$(printf '%s' "$KEY_ID" | tr -d '[:space:]')
TOKEN=$(printf '%s' "$TOKEN" | tr -d '[:space:]')
[ -n "$KEY_ID" ] && [ -n "$TOKEN" ] || { echo "key id or token is empty; nothing changed"; exit 1; }
sed -i -E '/^(TURN_PROVIDER|CLOUDFLARE_TURN_KEY_ID|CLOUDFLARE_TURN_API_TOKEN)=/d' "$F"
[ -z "$(tail -c1 "$F")" ] || echo >> "$F"
printf '%s\n' "TURN_PROVIDER=$PROVIDER" "CLOUDFLARE_TURN_KEY_ID=$KEY_ID" "CLOUDFLARE_TURN_API_TOKEN=$TOKEN" >> "$F"
echo "written to $F"
EOF
```

Then run it **on its own line** and answer the three prompts. Paste the token only at the hidden prompt:

```bash
. ~/deploy-steps13-16.vars; ( umask 077; bash ~/set-turn-env.sh "$ENV_FILE" )
```

Verify without printing the token, then remove the script:

```bash
. ~/deploy-steps13-16.vars
grep -E '^TURN_PROVIDER=' "$ENV_FILE"
# Names and value lengths only. Expected: 32 for the key id, 64 for the token (33 / 65 means a stray carriage return).
awk '/^CLOUDFLARE_TURN_(KEY_ID|API_TOKEN)=/{i=index($0,"="); print substr($0,1,i-1), length($0)-i}' "$ENV_FILE"
ls -l "$ENV_FILE"
rm ~/set-turn-env.sh
```

`read` keeps the token out of the screen and shell history, and `printf` is a shell builtin, so it does not show in the process list either. Never `cat` the env file while sharing your screen. The backups in `$B` hold secrets (env file, PM2 dump, and the nginx folder may include TLS keys): once the release is accepted, delete them with `sudo rm -rf "$B"`.

Do not set `BIND_HOST`: the default `127.0.0.1` is what you want here.

### A5. Pull and restart the backend

```bash
. ~/deploy-steps13-16.vars
cd ~/connect
git pull --ff-only
git log --oneline -3
git merge-base --is-ancestor c09463c2 HEAD && echo "steps 13-16 present" || echo "NOT present - stop (see section 0)"
git diff --name-only "$OLD" HEAD -- backend/package.json backend/package-lock.json
```

Only if the last command listed a file: `cd ~/connect/backend && npm ci --omit=dev`.

```bash
pm2 restart connect-uat-backend --kill-timeout 12000
pm2 save
```

### A6. Web

The zip is built on your PC (`d:\Humancare connect\uat-web-steps13-16.zip`) and uploaded to `~/`. It was built with `VITE_RTC_ADAPTIVE_VIDEO=true`, so it is **for UAT only**.

```bash
. ~/deploy-steps13-16.vars
cd ~
sha256sum uat-web-steps13-16.zip        # 6b511efc6ecc37bef09976b7c6662643c1bababc85eb26156b62f55388d521d7 (built 29 Nov 2026 from c09463c2)
rm -rf ~/uat-web-steps13-16 && mkdir ~/uat-web-steps13-16
unzip -q uat-web-steps13-16.zip -d ~/uat-web-steps13-16
ls ~/uat-web-steps13-16/index.html ~/uat-web-steps13-16/200.html
sudo cp -r ~/uat-web-steps13-16/. /usr/share/nginx/html/
```

Old hashed files are left in place on purpose: tabs already open can still load them. The backup in `$B/web.tar.gz` was taken in A2.

### A7. Health checks

On the server:

```bash
pm2 describe connect-uat-backend | grep -E "status|restarts|uptime"
pm2 logs connect-uat-backend --lines 60 --nostream      # expect "Server running on port 5000 (127.0.0.1)"
ss -ltnp | grep ':5000'                                 # expect 127.0.0.1:5000, not 0.0.0.0 or *
curl -sS http://127.0.0.1:5000/api/health; echo         # API Running...
curl -sS https://uat-api.humancareconnect.co/api/health; echo
curl -s -o /dev/null -w '%{http_code}\n' https://uat-api.humancareconnect.co/api/rtc/ice-servers   # 401
```

Run `pm2 describe` again after a minute: `restarts` must not be climbing.

From your own PC (not the server), the port must not answer (the UAT security group has not been checked; if this answered before the change, it must stop now):

```bash
curl -m 5 http://<UAT public IP>:5000/api/health          # must time out or be refused
```

### A8. Manual test

- Log in, open a data page, send a chat message (the socket works through nginx).
- Waiting screen and guest pre-join screen show the pre-call check; joining is never blocked by it.
- Appointment call and guest call between two devices, including one on mobile data.
- With `TURN_PROVIDER=cloudflare`: in the browser's network tab the `ice-servers` response lists `turn.cloudflare.com` next to the existing relay; `pm2 logs` has no `[turn] Cloudflare credentials unavailable` line.
- Android app (installed version): join an appointment call and a guest call.
- Weak network (UAT build only): throttle one side; the picture gets smaller, audio continues, and "turn camera off" is offered as a button.
- Admin call report shows the pre-check pass/fail.

### A9. Rollback (UAT)

Do only the parts that are broken. Start with `. ~/deploy-steps13-16.vars`.

**Only Cloudflare is a problem** (no code rollback):

```bash
sed -i -E 's/^TURN_PROVIDER=.*/TURN_PROVIDER=none/' "$ENV_FILE" && pm2 restart connect-uat-backend --kill-timeout 12000
```

**Only the loopback binding is a problem** (something must reach Node from another machine):

```bash
printf '\nBIND_HOST=0.0.0.0\n' >> "$ENV_FILE" && pm2 restart connect-uat-backend --kill-timeout 12000
```

**Backend code:**

```bash
cd ~/connect
git switch --detach "$OLD"
cp -p "$B/backend.env" "$ENV_FILE"
pm2 restart connect-uat-backend --kill-timeout 12000 && pm2 save
```

Later, `git switch <branch>` returns to the branch.

**Web:**

```bash
sudo mv /usr/share/nginx/html /usr/share/nginx/html.failed-$(date +%H%M)
sudo tar -C /usr/share/nginx -xzf "$B/web.tar.gz"
ls /usr/share/nginx/html/index.html
```

**nginx** (the new `127.0.0.1` line also works with the old backend, so this is rarely needed):

```bash
sudo cp -a "$B/nginx/." /etc/nginx/
sudo nginx -t && sudo systemctl reload nginx
```

Then repeat A7. With the old code `ss` shows the port on `*` again, which is expected.

---

## B. PRODUCTION

**Decide first:** `TURN_PROVIDER` stays `none` until you have made the privacy decision about sending relay traffic through Cloudflare. With `none` you can still store the key and token.

### B1. Look first (read only)

```bash
cd ~/connect
git branch --show-current          # main
git log --oneline -1
git status --short                 # frontend/.env.production shows as modified (local lines)
node -v                            # v18 or newer
pm2 list
pm2 jlist | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{for(const p of JSON.parse(s)){const e=p.pm2_env;console.log(p.name,"| cwd:",e.pm_cwd,"| script:",e.pm_exec_path,"| args:",[].concat(e.args||[]).join(" "),"| NODE_ENV:",e.NODE_ENV||"(unset)")}})'
ls -1 backend/.env*
ls /var/www/connect | head
grep -nE '^(VITE_LIVECHAT_ENABLED|VITE_RTC_DOCTOR_ICE_RESTART)=' frontend/.env.production
```

The last command must print both `VITE_LIVECHAT_ENABLED=true` and `VITE_RTC_DOCTOR_ICE_RESTART=false`. `frontend/.env.production` must **not** contain `VITE_RTC_ADAPTIVE_VIDEO=true`.

### B2. Backups

```bash
ENV_FILE="$HOME/connect/backend/.env.production"
B="$HOME/deploy-backup-steps13-16-$(date +%F-%H%M)"
mkdir -p "$B/nginx" && chmod 700 "$B"
OLD=$(git -C ~/connect rev-parse HEAD)
printf 'B=%q\nOLD=%q\nENV_FILE=%q\n' "$B" "$OLD" "$ENV_FILE" > ~/deploy-steps13-16.vars
cp -p "$ENV_FILE" "$B/backend.env"
cp -p ~/connect/frontend/.env.production "$B/frontend.env.production"
sudo cp -a /etc/nginx/. "$B/nginx/"
sudo tar -C /var/www -czf "$B/web.tar.gz" connect
pm2 save && cp ~/.pm2/dump.pm2 "$B/dump.pm2"
cat ~/deploy-steps13-16.vars && ls -l "$B"
```

### B3. nginx: BOTH site files

Seen on this server (29 Nov 2026): **6** `proxy_pass http://localhost:5000;` lines, 3 in each of the two files, and node on `0.0.0.0:5000`.

```bash
sudo grep -RnE "localhost:5000" /etc/nginx/           # expected: 3 lines in each of the two enabled files
ls -l /etc/nginx/sites-enabled/
ss -ltnp | grep ':5000'                               # expected: 0.0.0.0:5000
```

```bash
for f in /etc/nginx/sites-enabled/origin-cloudfront /etc/nginx/sites-enabled/default; do sudo sed -i --follow-symlinks -E 's/\blocalhost:5000\b/127.0.0.1:5000/g' "$f"; done
sudo grep -RnE "localhost:5000" /etc/nginx/sites-enabled/ /etc/nginx/conf.d/ /etc/nginx/nginx.conf    # must print nothing
sudo grep -nE "127\.0\.0\.1:5000" /etc/nginx/sites-enabled/origin-cloudfront /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
curl -sS https://humancareconnect.co/api/health; echo
```

Each file must show 3 `127.0.0.1:5000` lines. A leftover match in `sites-available` that is not enabled is harmless. If `nginx -t` fails, go to B10 "nginx" and do not reload.

### B4. Backend env

Run the A4 steps unchanged (check the two required settings, create `~/set-turn-env.sh`, run it, verify, delete it). `ENV_FILE` is already the production file through `~/deploy-steps13-16.vars`. Answer `none` for `TURN_PROVIDER` unless you have decided otherwise.

### B5. Pull

```bash
. ~/deploy-steps13-16.vars
cd ~/connect
git pull --ff-only
git log --oneline -3
git merge-base --is-ancestor c09463c2 HEAD && echo "steps 13-16 present" || echo "NOT present - stop (see section 0)"
grep -nE '^(VITE_LIVECHAT_ENABLED|VITE_RTC_DOCTOR_ICE_RESTART)=' frontend/.env.production
git diff --name-only "$OLD" HEAD -- backend/package-lock.json frontend/package-lock.json
```

Both `VITE_` lines must still print.

If `git pull` refuses because of local changes to `frontend/.env.production`:

```bash
git stash push -- frontend/.env.production
git pull --ff-only
git stash pop
grep -nE '^(VITE_LIVECHAT_ENABLED|VITE_RTC_DOCTOR_ICE_RESTART)=' frontend/.env.production
```

On a stash conflict, put the saved copy back: `cp -p "$B/frontend.env.production" frontend/.env.production`, then compare it with `git show HEAD:frontend/.env.production`.

### B6. Build the web (the live site is not touched yet)

If B5 listed a lockfile, first run `npm ci` in that folder (`backend`: `npm ci --omit=dev`; `frontend`: `npm ci`).

```bash
cd ~/connect/frontend
npm run build:prod
ls dist/index.html dist/200.html
grep -rl "uat-api.humancareconnect.co" dist/assets | head    # must print nothing
```

Continue only if the build finished without errors.

### B7. Restart the backend, then publish the web

```bash
pm2 restart humancareconnect-backend --kill-timeout 12000
pm2 save
curl -sS http://127.0.0.1:5000/api/health; echo
```

Only after that prints `API Running...`:

```bash
sudo chown -R ubuntu:ubuntu /var/www/connect
rsync -a ~/connect/frontend/dist/ /var/www/connect/
umask 022 && chmod -R a+rX /var/www/connect
```

Invalidate CloudFront (needs AWS CLI credentials with `cloudfront:CreateInvalidation`; otherwise use the console: distribution `E84JWW65B82QH`, Invalidations, path `/*`):

```bash
aws cloudfront create-invalidation --distribution-id E84JWW65B82QH --paths "/*"
```

### B8. Health checks

```bash
pm2 describe humancareconnect-backend | grep -E "status|restarts|uptime"
pm2 logs humancareconnect-backend --lines 60 --nostream   # expect "Server running on port 5000 (127.0.0.1)"
ss -ltnp | grep ':5000'                                   # expect 127.0.0.1:5000
curl -sS https://humancareconnect.co/api/health; echo
curl -s -o /dev/null -w '%{http_code}\n' https://humancareconnect.co/api/rtc/ice-servers     # 401
curl -sI https://humancareconnect.co/ | head -1           # HTTP/2 200
```

The AWS security group already has port 5000 closed, so an outside `curl` times out with or without this change. The `ss` line above is the real check of the new binding.

With `TURN_PROVIDER=cloudflare`, check the keys themselves. This prints only the HTTP status, which must be **201**:

```bash
cd ~/connect/backend && node -e 'require("dotenv").config({path:".env.production"}); const e=process.env;
fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${e.CLOUDFLARE_TURN_KEY_ID}/credentials/generate-ice-servers`,
 {method:"POST",headers:{Authorization:`Bearer ${e.CLOUDFLARE_TURN_API_TOKEN}`,"Content-Type":"application/json"},body:JSON.stringify({ttl:600})})
 .then(r=>console.log(r.status), x=>console.log(x.name))'
```

If it is not 201, the backend log shows `using coturn only` (missing settings at start-up, or `[turn] Cloudflare credentials unavailable`).

### B9. Manual test

Same list as A8, except the weak-network offer (off in production). Check the live chat widget is present.

### B10. Rollback (PRODUCTION)

Start with `. ~/deploy-steps13-16.vars`.

**Only Cloudflare:**

```bash
sed -i -E 's/^TURN_PROVIDER=.*/TURN_PROVIDER=none/' "$ENV_FILE" && pm2 restart humancareconnect-backend --kill-timeout 12000
```

**Only the loopback binding:**

```bash
printf '\nBIND_HOST=0.0.0.0\n' >> "$ENV_FILE" && pm2 restart humancareconnect-backend --kill-timeout 12000
```

**Web** (fastest, no rebuild):

```bash
sudo mv /var/www/connect /var/www/connect.failed-$(date +%H%M)
sudo tar -C /var/www -xzf "$B/web.tar.gz"
ls /var/www/connect/index.html
aws cloudfront create-invalidation --distribution-id E84JWW65B82QH --paths "/*"
```

**Backend code:**

```bash
cd ~/connect
git switch --detach "$OLD"
cp -p "$B/backend.env" "$ENV_FILE"
pm2 restart humancareconnect-backend --kill-timeout 12000 && pm2 save
```

If `git switch` refuses because of `frontend/.env.production`, run `git stash push -- frontend/.env.production`, switch, then `cp -p "$B/frontend.env.production" frontend/.env.production`. Afterwards `git switch main` returns to the branch.

**nginx** (rarely needed):

```bash
sudo cp -a "$B/nginx/." /etc/nginx/
sudo nginx -t && sudo systemctl reload nginx
```

Then repeat B8.

---

## Not verified

These commands were written from the repository, your server description and your nginx / `ss` output of 29 Nov 2026. The "Record" section is what was reported as done on production. The command blocks were **not** run as written by their author, including the new length check and the 201 check. Confirm in particular:

- which env file each PM2 process reads (A1 / B1);
- that the web root is a plain copy of `frontend/dist`;
- on UAT, that the AWS security group does not need port 5000 open for anything (production: port 5000 is closed).
