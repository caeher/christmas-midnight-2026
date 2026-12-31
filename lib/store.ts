import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { targetMs, place, type PublicFirework, type Input } from "./fireworks";

type Entry = { ipHash: string; createdAt: number; firework: PublicFirework };
const dir = process.env.DATA_DIR || path.join(process.cwd(), "data");
const file = path.join(dir, "fireworks.json");
let cache: Entry[] | undefined;
let queue = Promise.resolve();
function serial<T>(action: () => Promise<T>) {
  const result = queue.then(action);
  queue = result.then(
    () => {},
    () => {},
  );
  return result;
}
async function read() {
  if (!cache) {
    try {
      cache = JSON.parse(await readFile(file, "utf8")) as Entry[];
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      cache = [];
    }
  }
  return cache;
}
async function persist(next: Entry[]) {
  await mkdir(dir, { recursive: true });
  await writeFile(file + ".tmp", JSON.stringify(next), {
    mode: 0o600,
    flush: true,
  });
  await rename(file + ".tmp", file);
  cache = next;
}
export function identify(headers: Headers) {
  const ip =
    headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    headers.get("x-real-ip")?.trim() ||
    "127.0.0.1";
  return createHash("sha256")
    .update((process.env.IP_SALT || "newyear-2027-sv-salt") + ":" + ip)
    .digest("hex");
}
export function list(ipHash: string) {
  return serial(async () => {
    const entries = await read();
    return {
      fireworks: entries.map((e) => e.firework),
      myFirework: entries.find((e) => e.ipHash === ipHash)?.firework ?? null,
      totalCount: entries.length,
      liveCount: entries.filter((e) => e.createdAt < targetMs).length,
    };
  });
}
export function insert(ipHash: string, input: Input) {
  return serial(async () => {
    const entries = await read();
    const existing = entries.find((e) => e.ipHash === ipHash);
    if (existing)
      return {
        status: 409,
        body: {
          error: "Ya agregaste un fuego artificial desde esta conexión.",
          myFirework: existing.firework,
        },
      };
    const firework = {
      id: randomUUID(),
      ...input,
      ...place(
        entries.map((e) => e.firework),
        input.fireworkId,
      ),
    };
    const next = [...entries, { ipHash, createdAt: Date.now(), firework }];
    await persist(next);
    return { status: 201, body: { firework, totalCount: next.length } };
  });
}
export function renameFirework(ipHash: string, name: string) {
  return serial(async () => {
    const entries = await read();
    const index = entries.findIndex((e) => e.ipHash === ipHash);
    if (index === -1)
      return {
        status: 404,
        body: {
          error: "Aún no has agregado un fuego artificial desde esta conexión.",
        },
      };
    const firework = { ...entries[index].firework, name };
    const next = entries.map((e, i) => (i === index ? { ...e, firework } : e));
    await persist(next);
    return { status: 200, body: { firework } };
  });
}
