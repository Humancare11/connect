# nginx: proxy to 127.0.0.1 before the backend listens on loopback only

From this change the backend listens on `127.0.0.1` (IPv4) by default. `localhost`
can also resolve to `::1` (IPv6), where nothing listens, so every `proxy_pass` and
`upstream` entry for port 5000 must name `127.0.0.1`.

Nothing in this repository applies these steps. Run them on the server yourself.
They are safe **before** deploying the new backend, because the old one listens on
every interface. Do this first, then deploy.

Production has **two** site files that must both change: `origin-cloudfront` and
`default`.

## 1. Find every entry (read only)

```bash
sudo nginx -T 2>/dev/null | grep -nE "configuration file|server_name|upstream|proxy_pass|:5000"
sudo grep -RnE "localhost:5000" /etc/nginx/
ss -ltnp | grep ':5000'
```

The `grep` must list `origin-cloudfront` and `default` (on UAT, whatever files it
lists). Note their full paths.

## 2. Back up, then edit

Backups go outside `/etc/nginx`: a copy left in `sites-enabled` would be loaded as
a second site. `--follow-symlinks` keeps `sites-enabled` links as links.

```bash
mkdir -p ~/nginx-backup-$(date +%F)
FILES=$(sudo grep -RlE "localhost:5000" /etc/nginx/ | xargs -r -n1 readlink -f | sort -u)
echo "$FILES"                      # check: both origin-cloudfront and default
for f in $FILES; do sudo cp -a "$f" ~/nginx-backup-$(date +%F)/; done
for f in $FILES; do sudo sed -i --follow-symlinks -E 's/\blocalhost:5000\b/127.0.0.1:5000/g' "$f"; done
```

The exact change in each file:

```diff
-    proxy_pass http://localhost:5000;
+    proxy_pass http://127.0.0.1:5000;
```

A path after the port (`http://localhost:5000/api/`) is kept as it is.

## 3. Check and reload

```bash
sudo grep -RnE "localhost:5000" /etc/nginx/     # must print nothing
sudo grep -RnE "127\.0\.0\.1:5000" /etc/nginx/  # every former entry
sudo nginx -t && sudo systemctl reload nginx
```

If `nginx -t` fails, copy the backups back and do not reload.

## 4. After deploying the backend

```bash
ss -ltnp | grep ':5000'            # expect 127.0.0.1:5000, not 0.0.0.0:5000
```

Check login, a page that loads data, chat and a video call. From another machine,
`curl -m 5 http://<server public IP>:5000/api/rtc/ice-servers` must fail to connect.

## Rollback

Set `BIND_HOST=0.0.0.0` in the backend's environment file and restart the backend.
The nginx change can stay.
