import { db } from "@/lib/db";
import { findTrack } from "@/lib/apple";

export async function GET(req: Request) {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isSafeInteger(id) || id < 1)
    return Response.json(null, { status: 400 });
  const [song] = await (
    await db()
  )("SELECT artista, cancion, apple_music_id FROM canciones WHERE id=?", [id]);
  if (!song) return Response.json(null, { status: 404 });
  const { artista, cancion, apple_music_id: override } = song;
  const url = new URL(
    override
      ? "https://itunes.apple.com/lookup"
      : "https://itunes.apple.com/search",
  );
  url.searchParams.set("country", "CL");
  if (override) url.searchParams.set("id", override);
  else {
    url.searchParams.set("term", artista + " " + cancion);
    url.searchParams.set("entity", "song");
    url.searchParams.set("limit", "25");
  }
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(6500),
    });
    if (!res.ok) throw Error();
    const { results } = await res.json();
    const match = findTrack(results, artista!, cancion!, override || "");
    return Response.json(match, {
      headers: {
        "Cache-Control": match
          ? "public, max-age=120, s-maxage=1800"
          : "no-store",
      },
    });
  } catch {
    return Response.json(null, { status: 503 });
  }
}
