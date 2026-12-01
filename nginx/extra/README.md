# Other sites behind this nginx

dearguest's nginx owns ports 80 and 443 on the server. Another app on the same VPS
(e.g. familylineage) gets its domain by dropping one `<site>.conf` into the folder
mounted here. That folder is `NGINX_EXTRA_DIR` in `.env`, `/srv/proxy-extra` on
production. Neither app then needs to rebuild or redeploy the other.

## Steps
1. **Reach the other app.** Its containers join dearguest's network, in its own compose file:
   ```yaml
   networks:
     dearguest:
       external: true
       name: dearguest_default
   services:
     web:   # and every service nginx proxies to
       networks: [default, dearguest]
   ```
   Give each service a name that can't collide with dearguest's (`backend`, `db`, `redis`…),
   e.g. `fl-web`, `fl-api`. Don't publish its ports on the host.
2. **DNS.** Point the domain's `A` record at the server.
3. **Certificate.** dearguest's port 80 already answers every name's HTTP-01 challenge, so
   issue it with the same certbot service:
   ```sh
   docker compose -f docker-compose.prod.yml run --rm --entrypoint certbot certbot certonly \
     --webroot -w /var/www/certbot -d example.com --agree-tos --register-unsafely-without-email -n
   ```
   The certbot service renews it with the others, and nginx re-reads certificates every 6 h.
4. **Server block.** Write `/srv/proxy-extra/example.conf` (template below), then
   `docker exec dearguest-nginx-1 nginx -t && docker exec dearguest-nginx-1 nginx -s reload`.

```nginx
server {
    listen 443 ssl;
    http2 on;
    server_name example.com;
    ssl_certificate     /etc/letsencrypt/live/example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;
    client_max_body_size 20M;

    # Re-resolved every 10 s, so the other app can restart without a 502 here.
    resolver 127.0.0.11 valid=10s ipv6=off;
    set $fl_web fl-web:3000;

    location / {
        proxy_pass http://$fl_web;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Plain `http://` requests for the domain are already redirected to `https://` by dearguest's
port-80 server. Any name without its own block lands on dearguest's catch-all, which
redirects to vowvella.id.
