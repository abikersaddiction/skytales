# Deploying Skytales on 32-Bit ARM Linux (Raspberry Pi 4)

These templates target a headless 32-bit ARM host (`armv7l` / `armhf` / `linux-arm`).

## Files

- `Caddyfile.example` — HTTP reverse proxy on port `8080` (`auto_https off`) so existing services on ports `80`/`443` remain untouched.
- `Caddyfile.https.example` — Automatic HTTPS template (Option B) for hosts where Caddy can own ports `80` and `443`.
- `cloudflared-setup.md` — Cloudflare Tunnel setup guide (Option A) for public HTTPS without changing port `80`/`443` ownership.
- `skytales-api.service` — `systemd` unit for the self-contained `.NET 11` (`linux-arm`) backend listening on `127.0.0.1:5000`.
- `backup-sqlite.sh`, `skytales-backup.service`, `skytales-backup.timer` — Weekly online SQLite backup (`Wed 04:15`) storing compressed archives in `/var/backups/skytales/` (keeps 14 newest copies).
- `publish-pi.ps1` — Builds the Vue 3 frontend, publishes the self-contained `linux-arm` backend + `app/scenes/`, uploads the bundle via `scp`, and restarts `skytales-api`.

## Initial Host Setup

1. Create a dedicated system user and directories:
   ```bash
   sudo useradd --system --no-create-home --shell /usr/sbin/nologin skytales
   sudo mkdir -p /opt/skytales /var/lib/skytales /var/www/skytales /var/backups/skytales /etc/caddy
   sudo chown skytales:skytales /opt/skytales /var/lib/skytales
   ```
2. Install the 32-bit ARM (`armhf`) Caddy package or binary.
3. Copy `skytales-api.service` to `/etc/systemd/system/skytales-api.service` and `Caddyfile.example` to `/etc/caddy/Caddyfile`.
4. Run `.\deploy\publish-pi.ps1 -TargetHost <ssh-alias>` from Windows PowerShell.
5. Enable and start `skytales-api` and `caddy`:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable --now skytales-api caddy
   ```

## Automated SQLite Backups

Install `backup-sqlite.sh` to `/usr/local/bin/skytales-backup.sh` (`chmod +x`), copy the `.service` and `.timer` units to `/etc/systemd/system/`, then run:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now skytales-backup.timer
sudo systemctl start skytales-backup.service
```
