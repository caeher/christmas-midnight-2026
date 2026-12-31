# Deploy to 2026.server.caeher.com

Use a single Node.js 22.13+ process behind Nginx with a writable persistent directory outside the release. The file store serializes writes inside that process. Multiple workers or replicas would need a shared transactional store.

## Linux

Set a private, stable `IP_SALT` in the service environment before the first firework. Changing it resets recognition of existing visitors. Use the same environment on every restart. Keep the server clock synchronized.

```sh
npm ci && npm run build && PORT=3000 DATA_DIR=/root/newyear-2027/data npm start
```

For a non-root service, choose a directory owned by its service account, e.g. `/var/lib/newyear-2027`. Use `npm start -- -H 127.0.0.1` behind Nginx to keep port 3000 private. Back up `fireworks.json` and keep it outside the public web root.

For Windows PowerShell after building, use `$env:PORT="3000"`, set `$env:DATA_DIR` to a writable absolute path and run `npm start`.

## Nginx

Inside the TLS virtual host for `2026.server.caeher.com`, with the certificate already configured, use this location. This example assumes Nginx is the public edge. Reject incoming forwarded chains before appending the actual peer since the application uses the first address.

```nginx
location / {
    if ($http_x_forwarded_for != "") { return 400; }
    client_max_body_size 16k;
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_cache off;
}
```

If a CDN or load balancer sits in front of Nginx, restrict upstream access to trusted proxies, configure real IP handling for those proxies, remove the incoming-chain rejection and overwrite `X-Forwarded-For` with the verified `$remote_addr`. Never allow clients to choose the first address. Verify with `nginx -t` before reload. Check [the server clock](https://2026.server.caeher.com/api/time) and [the isolated preview](https://2026.server.caeher.com/?demo=100&autoplay=1).
