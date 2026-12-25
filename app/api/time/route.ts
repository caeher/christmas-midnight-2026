import { targetMs } from "@/lib/gifts";
export const dynamic = "force-dynamic";
export function GET() {
  const nowMs = Date.now();
  return Response.json(
    { nowMs, targetMs, isMidnight: nowMs >= targetMs },
    { headers: { "Cache-Control": "no-store" } },
  );
}
