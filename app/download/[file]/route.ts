import { db, downloads } from "@/lib/db";
import path from "node:path";
import { open } from "node:fs/promises";
import { Readable } from "node:stream";
export async function GET(
  _: Request,
  ctx: { params: Promise<{ file: string }> },
) {
  const { file } = await ctx.params;
  if (
    !/^[a-zA-Z0-9_.-]+\.(exe|zip)$/i.test(file) ||
    !(await (await db())("SELECT id FROM descargas WHERE archivo=?", [file]))
      .length
  )
    return new Response(null, { status: 404 });
  const handle = await open(
    path.join(/* turbopackIgnore: true */ downloads, file),
    "r",
  ).catch(() => null);
  if (!handle) return new Response(null, { status: 404 });
  const { size } = await handle.stat();
  return new Response(
    Readable.toWeb(handle.createReadStream()) as ReadableStream,
    {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": 'attachment; filename="' + file + '"',
        "Content-Length": String(size),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    },
  );
}
