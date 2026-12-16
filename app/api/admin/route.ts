import { appleId } from "@/lib/apple";
import { driveFile, driveError } from "@/lib/drive";
import { cookies } from "next/headers";
import { login, signedIn } from "@/lib/auth";
import { db, downloads } from "@/lib/db";
import { fields, Section } from "@/lib/catalog";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
const ok = () => Response.json({ ok: true });
class Invalid extends Error {}
async function cover(file: File) {
  if (file.size > 5 * 1024 * 1024)
    throw new Invalid("La imagen supera los 5 MB.");
  try {
    const data = await sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 25000000,
    })
      .rotate()
      .resize(640, 640, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 87 })
      .toBuffer();
    return "data:image/webp;base64," + data.toString("base64");
  } catch {
    throw new Invalid("No se pudo leer la portada.");
  }
}
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host"))
    return fail("Origen inválido.", 403);
  const action = new URL(req.url).searchParams.get("action");
  if (action !== "login" && !(await signedIn()))
    return fail("Inicia sesión de nuevo.", 401);
  if (action === "logout") {
    (await cookies()).delete("gh_session");
    return ok();
  }
  const length = Number(req.headers.get("content-length"));
  if (!length || length > (action === "login" ? 8192 : 257 * 1024 * 1024))
    return fail("Tamaño de solicitud inválido.", 413);
  let created = "";
  try {
    const form = await req.formData();
    const value = (key: string) => String(form.get(key) ?? "").trim();
    if (action === "login") {
      return (await login(
        value("usuario"),
        String(form.get("password") ?? ""),
        origin.startsWith("https:"),
      ))
        ? ok()
        : fail(
            "Acceso denegado. Verifica los datos o espera 30 segundos.",
            401,
          );
    }
    const section = value("section") as Section;
    if (!Object.hasOwn(fields, section)) return fail("Sección inválida.");
    const query = await db();
    const id = Number(value("id"));
    if (!Number.isSafeInteger(id) || id < 0) return fail("ID inválido.");
    const current = id
      ? (await query("SELECT * FROM " + section + " WHERE id=?", [id]))[0]
      : null;
    if (id && !current) return fail("No se encontró el registro.", 404);
    if (action === "delete" && current) {
      await query("DELETE FROM " + section + " WHERE id=?", [id]);
    } else if (action === "save") {
      const data: Record<string, string | number> = {};
      for (const field of fields[section]) {
        const input = value(field);
        if (
          !input ||
          input.length >
            (field === "lista_canciones"
              ? 15000
              : field.includes("descarga")
                ? 2048
                : 200)
        )
          return fail("Revisa el campo " + field + ".");
        if (field.includes("descarga") && !driveFile(input))
          return fail(driveError);
        data[field] = input;
      }
      if (section === "canciones" && form.has("apple_music_id")) {
        const input = value("apple_music_id");
        const id = input ? appleId(input) : "";
        if (id === null) return fail("Enlace de Apple Music inválido.");
        data.apple_music_id = id;
      }
      const file = form.get("file");
      if (file instanceof File && file.size) {
        if (section === "descargas") {
          const ext = path.extname(file.name).toLowerCase();
          const bytes = Buffer.from(await file.slice(0, 4).arrayBuffer());
          if (
            file.size > 256 * 1024 * 1024 ||
            !(
              (ext === ".exe" && bytes.toString("hex").startsWith("4d5a")) ||
              (ext === ".zip" && bytes.toString("hex").startsWith("504b0304"))
            )
          )
            return fail("Sube un EXE o ZIP válido de hasta 256 MB.");
          data.archivo = randomUUID() + ext;
          data.peso = file.size;
          const target = path.join(
            /* turbopackIgnore: true */ downloads,
            data.archivo,
          );
          await mkdir(downloads, { recursive: true });
          await writeFile(target, Buffer.from(await file.arrayBuffer()), {
            flag: "wx",
          });
          created = target;
        } else data.imagen = await cover(file);
      } else if (!current) return fail("Falta el archivo.");
      const keys = Object.keys(data);
      if (id)
        await query(
          "UPDATE " +
            section +
            " SET " +
            keys.map((k) => k + "=?").join(",") +
            " WHERE id=?",
          [...Object.values(data), id],
        );
      else
        await query(
          "INSERT INTO " +
            section +
            " (" +
            keys.join(",") +
            ") VALUES (" +
            keys.map(() => "?").join(",") +
            ")",
          Object.values(data),
        );
    } else return fail("Operación inválida.");
    const remove = current?.archivo && (created || action === "delete");
    created = "";
    if (remove && current?.archivo)
      await unlink(
        path.join(/* turbopackIgnore: true */ downloads, current.archivo),
      ).catch(console.error);
    return ok();
  } catch (err) {
    if (created) await unlink(created).catch(console.error);
    if (err instanceof Invalid) return fail(err.message);
    console.error(err);
    return fail(
      "No se pudo guardar. Revisa la configuración del servidor.",
      500,
    );
  }
}
