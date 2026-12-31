import { cleanName, validate } from "@/lib/fireworks";
import { identify, list, insert, renameFirework } from "@/lib/store";
export const dynamic = "force-dynamic";
const failure = () =>
  Response.json(
    {
      error:
        "No se pudo acceder a los fuegos artificiales. Inténtalo de nuevo.",
    },
    { status: 500 },
  );
export async function GET(request: Request) {
  try {
    return Response.json(await list(identify(request.headers)), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return failure();
  }
}
export async function POST(request: Request) {
  const input = validate(await request.json().catch(() => null));
  if (!input)
    return Response.json(
      { error: "Revisa el nombre y el fuego artificial." },
      { status: 400 },
    );
  try {
    const { body, status } = await insert(identify(request.headers), input);
    return Response.json(body, { status });
  } catch {
    return failure();
  }
}
export async function PATCH(request: Request) {
  const raw = (await request.json().catch(() => null)) as {
    name?: unknown;
  } | null;
  const checked = cleanName(raw?.name);
  if (!checked)
    return Response.json(
      { error: "Escribe un nombre de 1 a 28 caracteres." },
      { status: 400 },
    );
  try {
    const { body, status } = await renameFirework(
      identify(request.headers),
      checked,
    );
    return Response.json(body, { status });
  } catch {
    return failure();
  }
}
