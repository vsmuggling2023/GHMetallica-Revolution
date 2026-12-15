import { db } from "@/lib/db";
import { driveFile } from "@/lib/drive";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const section = params.get("section"),
    id = Number(params.get("id"));
  if (
    (section !== "canciones" && section !== "packs") ||
    !Number.isSafeInteger(id) ||
    id < 1
  )
    return new Response(null, { status: 400 });
  const [row] = await (
    await db()
  )(
    section === "canciones"
      ? "SELECT link_descarga FROM canciones WHERE id=?"
      : "SELECT descarga FROM packs WHERE id=?",
    [id],
  );
  const file = driveFile(row?.link_descarga || row?.descarga || "");
  if (!file) return new Response(null, { status: 404 });
  const apiKey = process.env.GOOGLE_DRIVE_API_KEY;
  const url = apiKey
    ? new URL(
        "https://www.googleapis.com/drive/v3/files/" + file.id + "?alt=media",
      )
    : new URL(
        "https://drive.usercontent.google.com/download?export=download&confirm=t&id=" +
          file.id,
      );
  const headers = new Headers();
  if (apiKey) {
    headers.set("X-Goog-Api-Key", apiKey);
    if (file.key)
      headers.set("X-Goog-Drive-Resource-Keys", file.id + "/" + file.key);
  } else if (file.key) url.searchParams.set("resourcekey", file.key);
  try {
    const res = await fetch(url, {
      headers,
      cache: "no-store",
      signal: request.signal,
      redirect: apiKey ? "error" : "follow",
    });
    const disposition = res.headers.get("content-disposition");
    if (
      !res.ok ||
      !res.body ||
      /html|json|xml/i.test(res.headers.get("content-type") || "") ||
      (!apiKey && !disposition?.toLowerCase().includes("attachment"))
    ) {
      await res.body?.cancel();
      return new Response(null, { status: res.status === 429 ? 429 : 403 });
    }
    const out = new Headers({
      "Content-Type": "application/octet-stream",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": disposition || "attachment",
    });
    const length = res.headers.get("content-length");
    if (length && !res.headers.has("content-encoding"))
      out.set("Content-Length", length);
    return new Response(res.body, { headers: out });
  } catch {
    return new Response(null, { status: 502 });
  }
}
