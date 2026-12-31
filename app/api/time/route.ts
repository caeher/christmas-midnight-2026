import { targetMs } from "@/lib/fireworks";
export const dynamic = "force-dynamic";
export function GET() {
  const nowMs = Date.now();
  return Response.json(
    { nowMs, targetMs, isMidnight: nowMs >= targetMs },
    { headers: { "Cache-Control": "no-store" } },
  );
}
