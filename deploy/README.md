# Deploying Skytales on 32-Bit ARM Linux (Raspberry Pi 4)

These templates target a headless 32-bit ARM host (`armv7l` / `armhf` / `linux-arm`).

## Files

- `Caddyfile.example` — HTTP reverse proxy on port `8080` (`auto_https off`) so existing services on ports `80`/`443` remain untouched.
- `skytales-api.service` — `systemd` unit for the self-contained `.NET 11` (`linux-arm`) backend listening on `127.0.0.1:5000`.
- `publish-pi.ps1` — Builds the Vue 3 frontend, publishes the self-contained `linux-arm` backend + `app/scenes/`, uploads the bundle via `scp`, and restarts `skytales-api`.

## Initial Host Setup

1. Create a dedicated system user and directories:
   ```bash
   sudo useradd --system --no-create-home --shell /usr/sbin/nologin skytales
   sudo mkdir -p /opt/skytales /var/lib/skytales /var/www/skytales /etc/caddy
   sudo chown skytales:skytales /opt/skytales /var/lib/skytales
   ```
2. Install the 32-bit ARM (`armv7`) Caddy binary to `/usr/local/bin/caddy` (or from `apt` if available for your release).
3. Copy `skytales-api.service` to `/etc/systemd/system/skytales-api.service` and `Caddyfile.example` to `/etc/caddy/Caddyfile`.
4. Run `.\deploy\publish-pi.ps1 -TargetHost <ssh-alias>` from Windows PowerShell.
5. Enable and start both services:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable --now skytales-api skytales-caddy
   ```
