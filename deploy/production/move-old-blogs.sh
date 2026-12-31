#!/usr/bin/env bash
# Moves the 14 old blog pages (17 Dec 2026) out of the website folder. Deletes nothing.
#   sudo bash move-old-blogs.sh <website root>          only shows what it would do
#   sudo bash move-old-blogs.sh <website root> --apply  moves the files
# <website root> = the nginx `root` that holds index.html. The backup folder is outside it, so nginx cannot serve it.
set -euo pipefail
ROOT="${1:?give the website root}"; ROOT="${ROOT%/}"; APPLY="${2:-}"
BACKUP="${BACKUP:-/var/backups/humancare/old-blogs-2026-12-31}"
[ -f "$ROOT/index.html" ] && [ -d "$ROOT/assets" ] || { echo "STOP: $ROOT is not the website root"; exit 1; }
case "$BACKUP/" in "$ROOT"/*) echo "STOP: the backup folder is inside the website root"; exit 1;; esac
FILES=(
  'are-online-doctors-real-doctors.html'
  'conditions-treated-through-telemedicine.html'
  'future-of-telemedicine.html'
  'how-does-a-telemedicine-appointment-work.html'
  'is-telemedicine-safe.html'
  'migraine-vs-headache-symptoms-causes-differences-and-treatment-options.html'
  'online-doctor-consultation.html'
  'telehealth-for-hypertension.html'
  'telemedicine-cost-usa.html'
  'telemedicine-services.html'
  'telemedicine-vs-in-person-doctor-visits.html'
  'top-telemedicine-platforms-providers.html'
  'uti-symptoms-causes-treatment-&-when-to-see-a-doctor.html'
  'what-is-telemedicine.html'
)
[ "$APPLY" = "--apply" ] && mkdir -p "$BACKUP"
n=0
for f in "${FILES[@]}"; do
  if [ ! -f "$ROOT/$f" ]; then echo "missing  $ROOT/$f"; continue; fi
  day="$(date -u -r "$ROOT/$f" +%F)"
  if [ "$day" != "2026-12-17" ]; then echo "SKIPPED (dated $day)  $ROOT/$f"; continue; fi
  if [ "$APPLY" = "--apply" ]; then mv -nv -- "$ROOT/$f" "$BACKUP/"; else echo "would move  $ROOT/$f"; fi
  n=$((n+1))
done
echo "$n of ${#FILES[@]} files. Backup folder: $BACKUP"
