# Moving Slid Phi Labs from Fly to AWS (Lightsail)

Status: prepared, not live. Nothing here creates AWS resources, changes DNS
or moves data until someone runs the steps below by hand.

## Why Lightsail

The site needs one always-on container with a persistent disk for `/data`
(logins, passkeys, sales and payout ledgers, claims, warrants). Lightsail
gives a fixed monthly price with disk, a static IP and 3 to 4 TB of transfer
included. ECS Fargate needs an ALB (about $16/month alone) plus EFS for the
disk; App Runner and Lightsail containers have no persistent disk.

| Option | Runs | Monthly (us-east-1, Dec 2026 list price) |
|---|---|---|
| Lightsail 4 GB / 80 GB SSD | site + lab-store (2 GB) + Caddy | $24 |
| Lightsail 2 GB / 60 GB SSD | site + Caddy only | $12 |
| Daily snapshot of either disk | backups | about $0.05 per GB-month used |

Static IP is free while attached. Images are pulled from GHCR (no ECR cost).

## Layout on the instance

```
/srv/slidphilabs/
  docker-compose.yml   (this folder)
  Caddyfile            (this folder)
  .env                 (from env.example: ACME_EMAIL, image tags)
  site.env             (secret values, filled on the box only)
  lab-store.env
  data/                (the old Fly volume spl_auth, owned by uid 1000)
```

Caddy terminates TLS for www.slidphilabs.com, slidphilabs.com and
persist.slidphilabs.com and strips any incoming `Fly-Client-IP` header,
because the app trusts that header first and nothing off Fly sets it.

## Steps (each needs an explicit yes from the owner)

Target (owner's pick, Dec 19): the existing `slidphilabs-web` server in AWS
account ending 9255 (us-east-1, 4 GB, static IP 34.205.59.32, ports 22/80/443
open). A second server, `slidphilabs-apps` (52.206.165.222), also exists.
Both were made Dec 15; what runs on them must be checked before step 2.

1. Log in (Lightsail's short-lived SSH key) and record what already runs.
2. Run `bootstrap.sh` as root. Copy this folder's files to `/srv/slidphilabs`.
3. Write `site.env` (NAME=value lines) for the names `fly secrets list -a spl-slidphilabs` shows; `site.env.names` lists the ones the code reads.
4. Add repo secrets `LIGHTSAIL_HOST`, `LIGHTSAIL_SSH_KEY`, `LIGHTSAIL_KNOWN_HOSTS`,
   `GHCR_READ_USER`, `GHCR_READ_TOKEN` (read:packages only).
5. Run the "Deploy Slid Phi Labs to AWS Lightsail" workflow by hand.
6. Get the data off Fly. Saved Dec 17 on two Fly volumes that don't expire:
   `spl_auth_rescue` (from the Dec 16 snapshot) and `spl_auth_dec12`.
   `copy-data-from-fly.sh` streams one to the server and restores it.
   Manual version, from a snapshot:
   ```
   fly volumes snapshots list vol_vdepm3q5g0m569x4
   fly volumes create spl_auth_restore --snapshot-id <newest id> -s <size> -a spl-slidphilabs -r iad
   fly machine run alpine --volume spl_auth_restore:/data -a spl-slidphilabs -- sleep 3600
   fly ssh console -a spl-slidphilabs -s   # pick that machine
   tar -czf /tmp/data.tar.gz -C /data .    # then `fly ssh sftp get /tmp/data.tar.gz`
   ```
   Fly keeps daily snapshots for 5 days by default, so this is time-limited.
   Copy the tarball to the instance and run `restore-data.sh data.tar.gz`.
7. Check the site on the instance (`curl -H 'Host: www.slidphilabs.com' http://<ip>`),
   then change DNS at the registrar: A records for `www`, `@` and `persist`
   to the static IP; remove the Fly AAAA record. Caddy gets certificates
   once DNS resolves.
8. After a quiet day on AWS: switch `.github/workflows/fly-deploy.yml` off,
   point `uptime.yml` at the new hosts, and stop the Fly apps.

## Other Fly apps

The lab's repositories name about 20 more Fly apps (cuni studio,
gitdepot-hub, agentrider, rider-x402, riderxl, l33tsaas, quikgater,
awlpay, agentill-demo, rider-tollkeeper, teachaid and others). Which ones are
still live needs `fly apps list` with the owner's access. Small ones can join
this compose file as extra services; ones with volumes need the same
snapshot restore as step 6.
