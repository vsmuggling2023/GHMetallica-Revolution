export type Entry = {
  key: string;
  title: string;
  link: string;
  blob?: Blob;
  filename?: string;
  failed?: boolean;
};

function filename(res: Response, item: Entry) {
  const header = res.headers.get("content-disposition") || "";
  let name = header.match(/filename\*\s*=\s*UTF-8''([^;]+)/i)?.[1];
  if (name)
    try {
      name = decodeURIComponent(name);
    } catch {
      name = undefined;
    }
  name =
    name ||
    header.match(/filename\s*=\s*"?([^";]+)/i)?.[1] ||
    item.title + ".ghmpack";
  return (
    name
      .replace(/[\\/:*?"<>|\p{Cc}]/gu, "_")
      .replace(/^\.+/, "_")
      .trim() || "custom.ghmpack"
  );
}

export async function collect(
  batch: Entry[],
  signal: AbortSignal,
  update: (p: { key: string; bytes: number; total: number }) => void,
  set: (rows: Entry[]) => void,
) {
  for (const item of batch) {
    if (item.blob) continue;
    const [section, id] = item.key.split("-");
    update({ key: item.key, bytes: 0, total: 0 });
    try {
      const res = await fetch("/api/drive?section=" + section + "&id=" + id, {
        signal,
      });
      if (!res.ok || !res.body) throw Error();
      const total = Number(res.headers.get("content-length")) || 0;
      let bytes = 0;
      const stream = res.body.pipeThrough(
        new TransformStream<Uint8Array, Uint8Array>({
          transform(chunk, out) {
            bytes += chunk.byteLength;
            update({ key: item.key, bytes, total });
            out.enqueue(chunk);
          },
        }),
      );
      const blob = await new Response(stream).blob();
      if (!blob.size || (total && blob.size !== total)) throw Error();
      item.filename = filename(res, item);
      item.blob = blob;
    } catch {
      if (signal.aborted) return;
      item.failed = true;
    }
    set(batch.map((i) => ({ ...i })));
  }
  if (batch.some((i) => !i.blob)) return;
  update({ key: "", bytes: 0, total: 0 });
  let blob = batch[0].blob!,
    name = batch[0].filename!;
  if (batch.length > 1) {
    const { ZipWriter, BlobWriter, BlobReader } =
      await import("@zip.js/zip.js");
    const archive = new ZipWriter(new BlobWriter("application/zip"), {
      level: 0,
      useWebWorkers: false,
    });
    const used = new Set<string>();
    for (const item of batch) {
      signal.throwIfAborted();
      let file = item.filename!;
      while (used.has(file.toLowerCase())) file = item.key + "-" + file;
      used.add(file.toLowerCase());
      await archive.add(file, new BlobReader(item.blob!), { signal });
    }
    blob = await archive.close();
    name = "GHMetallica-Customs.zip";
  }
  signal.throwIfAborted();

  return { blob, name };
}
