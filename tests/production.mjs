// Run only against a newly spawned server with a private, empty data directory.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import profiles from "../public/assets/data/fireworks_manifest.json" with { type: "json" };

const dir = await mkdtemp(join(tmpdir(), "navidad-test-"));
const probe = createServer().listen(0, "127.0.0.1");
await once(probe, "listening");
const port = probe.address().port;
probe.close();
await once(probe, "close");
const root = "http://127.0.0.1:" + port + "/api/";
const input = {
  name: "  Sofía  ",
  size: "md",
  designId: "01_classic_red_gold",
};
const headers = {
  "x-forwarded-for": "192.0.2.1, 192.0.2.9",
  "x-real-ip": "192.0.2.2",
};
const post = (h = headers, payload = input) =>
  fetch(root + "gifts", {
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
      env: { ...process.env, DATA_DIR: dir },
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
  assert.equal(time.targetMs, Date.parse("2026-12-25T06:00:00Z"));
  assert.equal(time.isMidnight, time.nowMs >= time.targetMs);
  assert.ok(Math.abs(Date.now() - time.nowMs) < 10000);
  for (const invalid of [
    { name: " " },
    { name: "x".repeat(29) },
    { size: "other" },
    { designId: "unknown" },
  ])
    await body(await post(headers, { ...input, ...invalid }), 400);
  const { gift } = await body(await post(), 201);
  assert.equal(gift.name, "Sofía");
  const duplicate = await body(
    await post({ "x-forwarded-for": "192.0.2.1" }),
    409,
  );
  assert.deepEqual(duplicate.myGift, gift);
  assert.deepEqual(await body(await fetch(root + "gifts", { headers }), 200), {
    myGift: gift,
    gifts: [gift],
    totalCount: 1,
  });
  console.log(
    "Time, input validation, POST 201, duplicate 409, GET and privacy passed",
  );
  const responses = await Promise.all(
    Array.from({ length: 12 }, () =>
      post({ "x-forwarded-for": "", "x-real-ip": "192.0.2.2" }),
    ),
  );
  assert.equal(responses.filter((r) => r.status === 201).length, 1);
  assert.equal(responses.filter((r) => r.status === 409).length, 11);
  for (let i = 0; i < 160; i += 10) {
    await Promise.all(
      Array.from({ length: 10 }, async (_, j) =>
        body(
          await post(
            { "x-forwarded-for": "192.0.2." + (i + j + 3) },
            { ...input, size: profiles[j % 5].size },
          ),
          201,
        ),
      ),
    );
  }
  await stop();
  assert.equal(
    JSON.parse(await readFile(join(dir, "gifts.json"), "utf8")).length,
    162,
  );
  await start();
  const { gifts, totalCount, myGift } = await body(
    await fetch(root + "gifts", { headers }),
    200,
  );
  assert.deepEqual(myGift, gift);
  assert.equal(totalCount, 162);
  const radius = (g) => {
    const d = profiles.find((p) => p.size === g.size).fits_gift_box_m;
    return Math.hypot(d.width, d.depth) / 2;
  };
  for (const [i, g] of gifts.entries()) {
    assert.ok(Math.hypot(g.x, g.z) >= 1.15 + radius(g));
    for (const other of gifts.slice(0, i))
      assert.ok(
        Math.hypot(g.x - other.x, g.z - other.z) > radius(g) + radius(other),
      );
  }
  console.log(
    "Concurrent deduplication, persistence across restart and all pairs of 162 gifts passed",
  );
} finally {
  await stop();
  await rm(dir, { recursive: true, force: true });
}
