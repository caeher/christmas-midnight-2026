// Run only against a newly spawned server with a private, empty data directory.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import profiles from "../public/assets/data/fireworks_manifest.json" with { type: "json" };

assert.equal(profiles.length, 12);
assert.deepEqual(
  profiles.map((p) => p.burst_shape),
  "star peony willow double_ring_snowflake grand_chrysanthemum golden_palm heart saturn crossette strobe_glitter roman_candle kamuro".split(
    " ",
  ),
);
assert.equal(new Set(profiles.map((p) => p.id)).size, 12);
assert.equal(new Set(profiles.map((p) => p.sound_profile)).size, 12);
for (const p of profiles) {
  assert.match(p.size, /^(xs|sm|md|lg|xl|xxl)$/);
  assert.equal(p.glb, "/assets/models/fireworks/fw_" + p.id + ".glb");
  const glb = await readFile(join("public", p.glb));
  assert.equal(glb.toString("ascii", 0, 4), "glTF");
  const doc = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  assert.ok(doc.nodes.some((n) => /FuseEmber|Ember_Glow/.test(n.name)));
  assert.ok(p.name && p.label && p.description && p.sound_profile);
  assert.ok(
    p.ascent_height_m > 5 &&
      p.burst_radius_m > 0 &&
      p.particle_count > 0 &&
      p.trail_length > 0 &&
      p.duration_sec > 0 &&
      p.gravity > 0,
  );
  assert.equal(typeof p.secondary_crackle, "boolean");
  for (const palette of [p.primary_colors, p.secondary_colors])
    assert.ok(
      palette.length && palette.every((c) => /^#[0-9a-f]{6}$/i.test(c)),
    );
  for (const key of ["width", "depth"])
    assert.ok(
      Math.abs(p.footprint_m[key] - p.dimensions_m[key] * p.display_scale) <
        1e-5,
    );
  const h = p.dimensions_m.height * p.display_scale;
  assert.ok(h >= 0.299 && h <= 0.86);
}
const dir = await mkdtemp(join(tmpdir(), "newyear-test-"));
const probe = createServer().listen(0, "127.0.0.1");
await once(probe, "listening");
const port = probe.address().port;
probe.close();
await once(probe, "close");
const root = "http://127.0.0.1:" + port + "/api/";
const input = {
  name: "  Sofía  ",
  fireworkId: profiles[0].id,
};
const headers = {
  "x-forwarded-for": "192.0.2.1, 192.0.2.9",
  "x-real-ip": "192.0.2.2",
};
const post = (h = headers, payload = input) =>
  fetch(root + "fireworks", {
    method: "POST",
    headers: h,
    body: JSON.stringify(payload),
  });
async function body(r, status) {
  assert.equal(r.status, status);
  const text = await r.text();
  assert.doesNotMatch(text, /ipHash|192\.0\.2\.|[0-9a-f]{64}/i);
  return JSON.parse(text);
}
let server;
async function start() {
  server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      String(port),
    ],
    {
      env: { ...process.env, IP_SALT: "isolated-test-salt", DATA_DIR: dir },
      windowsHide: true,
      stdio: "inherit",
    },
  );
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(root + "time");
      return await body(r, 200);
    } catch {
      await sleep(150);
    }
  }
  throw Error("Server startup timed out");
}
async function stop() {
  if (server?.exitCode === null && server.signalCode === null) {
    const exit = once(server, "exit");
    server.kill();
    await exit;
  }
}
try {
  const time = await start();
  assert.equal(time.targetMs, Date.parse("2027-01-01T00:00:00-06:00"));
  const html = await (await fetch(root.replace("/api/", "/"))).text();
  assert.match(html, /Año Nuevo 2027/);
  assert.doesNotMatch(html, /ai labs|Probar Show|regalos|navidad/i);
  assert.equal(time.isMidnight, time.nowMs >= time.targetMs);
  assert.ok(Math.abs(Date.now() - time.nowMs) < 10000);
  for (const invalid of [
    { name: " " },
    { name: "x".repeat(29) },
    { fireworkId: null },
    { fireworkId: "unknown" },
    { name: "<>\u0001" },
    { name: 42 },
  ])
    await body(await post(headers, { ...input, ...invalid }), 400);
  const patch = (name, h = headers) =>
    fetch(root + "fireworks", {
      method: "PATCH",
      headers: h,
      body: JSON.stringify({ name }),
    });
  await body(await patch("Ana"), 404);
  const { firework } = await body(await post(), 201);
  assert.equal(firework.name, "Sofía");
  const duplicate = await body(
    await post({ "x-forwarded-for": "192.0.2.1" }),
    409,
  );
  assert.deepEqual(duplicate.myFirework, firework);
  assert.deepEqual(
    await body(await fetch(root + "fireworks", { headers }), 200),
    {
      myFirework: firework,
      fireworks: [firework],
      totalCount: 1,
      liveCount: time.isMidnight ? 0 : 1,
    },
  );
  console.log(
    "Time, input validation, POST 201, duplicate 409, GET and privacy passed",
  );
  for (const invalid of ["<>", "a".repeat(29), false, null])
    await body(await patch(invalid), 400);
  const renamed = await body(await patch(" <Jose\u0301>\u0000 "), 200);
  assert.deepEqual(renamed.firework, { ...firework, name: "José" });
  await body(await patch("Intruso", { "x-forwarded-for": "192.0.2.55" }), 404);
  const responses = await Promise.all(
    Array.from({ length: 12 }, () =>
      post({ "x-forwarded-for": "", "x-real-ip": "192.0.2.2" }),
    ),
  );
  assert.equal(responses.filter((r) => r.status === 201).length, 1);
  assert.equal(responses.filter((r) => r.status === 409).length, 11);
  for (let i = 0; i < 100; i += 10) {
    await Promise.all(
      Array.from({ length: 10 }, async (_, j) =>
        body(
          await post(
            { "x-forwarded-for": "192.0.2." + (i + j + 3) },
            { ...input, fireworkId: profiles[(i + j + 1) % 12].id },
          ),
          201,
        ),
      ),
    );
  }
  for (const r of responses) await body(r, r.status);
  await stop();
  const stored = await readFile(join(dir, "fireworks.json"), "utf8");
  assert.ok(!stored.includes("192.0.2."));
  assert.equal(
    JSON.parse(stored)[0].ipHash,
    createHash("sha256").update("isolated-test-salt:192.0.2.1").digest("hex"),
  );
  assert.equal(JSON.parse(stored).length, 102);
  await start();
  const { fireworks, totalCount, myFirework } = await body(
    await fetch(root + "fireworks", { headers }),
    200,
  );
  assert.deepEqual(myFirework, renamed.firework);
  assert.equal(new Set(fireworks.map((g) => g.fireworkId)).size, 12);
  assert.equal(totalCount, 102);
  const radius = (g) => {
    const d = profiles.find((p) => p.id === g.fireworkId).footprint_m;
    return Math.hypot(d.width, d.depth) / 2;
  };
  for (const [i, g] of fireworks.entries()) {
    assert.ok(
      Math.abs(g.z + 6.25) > radius(g) + 0.35 ||
        Math.abs(g.x) > 3.5 + radius(g),
    );
    assert.ok(Math.hypot(g.x, g.z) >= 1.15 + radius(g));
    for (const other of fireworks.slice(0, i))
      assert.ok(
        Math.hypot(g.x - other.x, g.z - other.z) > radius(g) + radius(other),
      );
  }
  console.log(
    "Concurrent deduplication, persistence across restart and all pairs of 102 fireworks passed",
  );
} finally {
  await stop();
  await rm(dir, { recursive: true, force: true });
}
