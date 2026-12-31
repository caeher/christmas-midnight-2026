# Año Nuevo 2027 · El Salvador

The open-air plaza uses Next.js, React Three Fiber and WebGL 2. The models, fonts and finale patterns are local. The sound button starts an original eight-bar Web Audio loop and enables launch effects.

## Local development

Run `npm ci` and `npm run dev` with Node.js 22.13+ and npm. Open [the plaza](http://localhost:3000). Drag to orbit, pinch or scroll to zoom, and select a launcher to focus it.

The browser estimates server time with `/api/time` and a round-trip midpoint. The live show begins at 00:00 on January 1, 2027 in El Salvador (06:00 UTC). Its roster includes entries registered before midnight. Late arrivals join at the current elapsed time. Replays include later additions. Empty shows use 15 local entries.

## Preview

- [100 launchers](http://localhost:3000/?demo=100) uses every model. Creating and renaming entries stays local. Only the clock uses a live API.
- [Autoplay](http://localhost:3000/?demo=100&autoplay=1) starts 3.5 seconds after scene readiness.
- In the browser console, use `window.__getShowState()` to inspect playback and `window.__triggerMidnightShow()` to replay.
- The sibling script `../fireworks/build_newyear_fireworks.py` generates the seven new models with Python 3.12, Pillow, NumPy and Blender 5.3.1. Use `--verify` for re-import checks only. The manifest stores original GLB dimensions in meters, a display scale multiplier and the scaled footprint in meters.

## Production and checks

```sh
npm ci
npx tsc --noEmit
npm run build
node tests/production.mjs
npm start
```

The smoke test starts its own production server on a spare loopback port, tests the APIs, restarts the process and removes its temporary store. For a Linux deployment with persistent data see [DEPLOY.md](DEPLOY.md).

Use `GET /api/fireworks` for the public roster, caller’s entry, total count and pre-midnight count. Send `name` and `fireworkId` to POST, or `name` to PATCH. Names are public. Visitors sharing an IP share one entry. Set a stable private `IP_SALT` and configure the trusted reverse proxy before launch. Run one process per store. The default file is `data/fireworks.json`.
