#!/usr/bin/env bash
# One-time setup on a fresh Ubuntu 24.04 Lightsail instance. Run as root.
# Installs Docker, creates the data directory and a deploy user.
set -euo pipefail

apt-get update
apt-get install -y ca-certificates curl
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
. /etc/os-release
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" \
  > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

id deploy >/dev/null 2>&1 || useradd -m -s /bin/bash -G docker deploy
install -d -o deploy -g deploy -m 0750 /srv/slidphilabs
install -d -o 1000 -g 1000 -m 0700 /srv/slidphilabs/data

# Small swap so the 2 GB lab-store build tools never OOM the box.
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
echo "bootstrap done; copy docker-compose.yml, Caddyfile, site.env, lab-store.env to /srv/slidphilabs"
