#!/usr/bin/env bash
# Restore the site's /data (logins, passkeys, ledgers, claims, payouts)
# from a tarball taken off the Fly volume. Run on the Lightsail box as root.
# Usage: restore-data.sh /path/to/spl_auth-data.tar.gz
set -euo pipefail
tarball="${1:?usage: restore-data.sh <tarball>}"
dest=/srv/slidphilabs/data

cd /srv/slidphilabs
docker compose stop site || true
if [ -n "$(ls -A "$dest" 2>/dev/null)" ]; then
  mv "$dest" "${dest}.before-restore.$(date +%s)"
  install -d -o 1000 -g 1000 -m 0700 "$dest"
fi
tar -xzf "$tarball" -C "$dest"
chown -R 1000:1000 "$dest"
echo "files restored: $(find "$dest" -type f | wc -l)"
docker compose up -d site
