# Option A: Public HTTPS via Cloudflare Tunnel (`cloudflared`, 32-bit ARM)

Use this option when another local service (such as Pi-hole FTL) owns ports `80` and `443`. Cloudflare Tunnel terminates HTTPS at the edge and forwards traffic to Caddy on `http://127.0.0.1:8080` with no router port forwarding.

## Steps

1. Download the 32-bit ARM (`arm` / `armv7`) `cloudflared` binary from Cloudflare's official releases and verify the SHA256 checksum.
2. Install it to `/usr/local/bin/cloudflared` (`chmod +x`).
3. Authenticate and create a named tunnel:
   ```bash
   cloudflared tunnel login
   cloudflared tunnel create skytales
   ```
4. Configure `/etc/cloudflared/config.yml`:
   ```yaml
   tunnel: <TUNNEL_UUID>
   credentials-file: /etc/cloudflared/<TUNNEL_UUID>.json

   ingress:
     - hostname: skytales.example.com
       service: http://127.0.0.1:8080
     - service: http_status:404
   ```
5. Route DNS and install as a service:
   ```bash
   cloudflared tunnel route dns skytales skytales.example.com
   sudo cloudflared service install
   sudo systemctl enable --now cloudflared
   ```
6. Verify HTTPS access and confirm PWA installation works in a mobile browser.
