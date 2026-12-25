#!/usr/bin/env bash
# Stream the site's /data from the saved Fly volume straight to the
# Lightsail server, without writing it anywhere public.
# Needs: flyctl signed in for app spl-slidphilabs, and SSH access to the
# Lightsail box as `deploy` (LIGHTSAIL_HOST).
# Usage: LIGHTSAIL_HOST=34.205.59.32 ./copy-data-from-fly.sh [volume-name]
set -euo pipefail
APP=spl-slidphilabs
VOL="${1:-spl_auth_rescue}"     # Dec 16 backup; spl_auth_dec12 is the older one
HOST="${LIGHTSAIL_HOST:?set LIGHTSAIL_HOST}"

# A throwaway machine that mounts the saved volume, removed on exit.
MID=$(flyctl machine run alpine:3 --app "$APP" --region iad \
  --volume "$VOL:/data" --restart no --detach --json -- sleep 1800 | jq -r .id)
trap 'flyctl machine destroy "$MID" --app "$APP" --force >/dev/null 2>&1 || true' EXIT
flyctl machine wait "$MID" --app "$APP" --state started

echo "files on $VOL: $(flyctl ssh console -a "$APP" --machine "$MID" -C 'sh -c "find /data -type f | wc -l"')"
flyctl ssh console -a "$APP" --machine "$MID" -C 'tar -czf - -C /data .' \
  | ssh "deploy@$HOST" 'cat > /tmp/spl_auth-data.tar.gz'
ssh "deploy@$HOST" 'sudo /srv/slidphilabs/restore-data.sh /tmp/spl_auth-data.tar.gz && rm -f /tmp/spl_auth-data.tar.gz'
