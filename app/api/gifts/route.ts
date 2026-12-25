import { validate } from "@/lib/gifts";
import { identify, list, insert, renameGift } from "@/lib/store";
export const dynamic = "force-dynamic";
const failure = () =>
  Response.json(
    { error: "No se pudo acceder a los regalos. Inténtalo de nuevo." },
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
      { error: "Revisa el nombre, tamaño y diseño." },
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
  const raw = (await request.json().catch(() => null)) as { name?: unknown } | null;
  const checked = validate({
    name: raw?.name,
    size: "md",
    designId: "01_classic_red_gold",
  });
  if (!checked)
    return Response.json(
      { error: "Escribe un nombre de 1 a 28 caracteres." },
      { status: 400 },
    );
  try {
    const { body, status } = await renameGift(
      identify(request.headers),
      checked.name,
    );
    return Response.json(body, { status });
  } catch {
    return failure();
  }
}