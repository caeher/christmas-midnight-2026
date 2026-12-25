# Navidad 2026 · Ai Labs

A December night in El Salvador, built with Next.js App Router, TypeScript, Tailwind CSS, React Three Fiber, Three.js and drei. All fonts, GLBs, PBR textures and the 273-dot finale are served locally. A WebGL 2 browser is required.

## Local development

Use Node.js 22.13+ and npm. Run these commands from the web directory.

```sh
npm ci
npm run dev
```

Open [the plaza](http://localhost:3000). Drag to orbit and pinch or scroll to zoom. Sound starts muted. The clock follows the server and starts the show on crossing midnight on December 25 in America/El_Salvador (06:00 UTC). Visitors arriving afterward can replay it with **Probar Show**.

## Recording

- [100 gifts](http://localhost:3000/?demo=100) generates a local scene. Demo additions also stay local. The only live API used in demo mode is the clock.
- [Automatic recording preview](http://localhost:3000/?demo=100&autoplay=1) starts 3.5 seconds after scene readiness. The show runs for about 30 seconds. Enable audio manually if needed.
- In the browser console, use `window.__getShowState()` for readiness, phase, elapsed seconds, opened and total counts. Call `window.__triggerMidnightShow()` to start or replay. A preview with no gifts uses 15 temporary gifts.

## Production and checks

```sh
npm ci
npx tsc --noEmit
npm run build
node tests/production.mjs
npm start
```

The smoke test starts its own production server on a spare loopback port, tests the APIs, restarts the process and removes its temporary store. For a Linux deployment with persistent data see [DEPLOY.md](DEPLOY.md).

`GET /api/gifts` returns public gifts, the caller's gift and a count. `POST /api/gifts` accepts JSON with `name`, `size` and `designId`. The server checks the supplied manifests. Names are public. Connections sharing a public IP share a single gift. The default file is `data/gifts.json`. Run one server process per store.
