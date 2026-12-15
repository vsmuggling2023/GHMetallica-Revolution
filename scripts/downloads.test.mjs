import test from "node:test";
import assert from "node:assert/strict";
import { BlobReader, ZipReader, TextWriter } from "@zip.js/zip.js";
import { driveFile } from "../lib/drive.ts";
import { collect } from "../lib/collect.ts";
test("Drive file links only", () => {
  const id = "A1_0123456789";
  assert.equal(
    driveFile("https://drive.google.com/file/d/" + id + "/view?usp=sharing").id,
    id,
  );
  assert.equal(
    driveFile("https://drive.google.com/open?id=" + id + "&resourcekey=abc")
      .key,
    "abc",
  );
  for (const link of [
    "https://drive.google.com/drive/folders/" + id,
    "https://example.org/open?id=" + id,
    "https://drive.google.com.example.org/file/d/" + id + "/view",
  ])
    assert.equal(driveFile(link), null);
});
test("mixed queue, retry, blob and duplicate names", async (t) => {
  const batch = ["canciones-1", "packs-1"].map((key) => ({
    key,
    link: "",
    title: key,
  }));
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (url) => {
    if (++calls === 2) return new Response(null, { status: 403 });
    return new Response(url.includes("packs") ? "pack" : "song", {
      headers: {
        "content-disposition": 'attachment; filename="sample.ghmpack"',
      },
    });
  });
  const run = (rows) =>
    collect(
      rows,
      new AbortController().signal,
      () => {},
      () => {},
    );
  assert.equal(await run(batch), undefined);
  assert.ok(batch[1].failed);
  const result = await run(batch);
  assert.equal(calls, 3);
  const reader = new ZipReader(new BlobReader(result.blob));
  const files = await reader.getEntries();
  assert.deepEqual(
    files.map((f) => f.filename),
    ["sample.ghmpack", "packs-1-sample.ghmpack"],
  );
  assert.deepEqual(
    await Promise.all(files.map((f) => f.getData(new TextWriter()))),
    ["song", "pack"],
  );
  await reader.close();
  const single = await run([batch[0]]);
  assert.equal(single.name, "sample.ghmpack");
  assert.equal(await single.blob.text(), "song");
});
