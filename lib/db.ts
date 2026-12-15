import mysql from "mysql2/promise";
import { DatabaseSync } from "node:sqlite";
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { Item, Section } from "./catalog";

export const storage = path.resolve(
  /* turbopackIgnore: true */ process.env.STORAGE_DIR || "storage",
);
export const downloads = path.join(storage, "download");
const url = process.env.DATABASE_URL;
async function init() {
  await mkdir(downloads, { recursive: true });
  const pool = url ? mysql.createPool(url) : null;
  const sqlite = pool
    ? null
    : new DatabaseSync(path.join(storage, "catalog.sqlite"));
  async function query(sql: string, args: (string | number)[] = []) {
    if (pool) {
      const [rows] = await pool.execute(sql, args);
      return Array.isArray(rows)
        ? (rows as Item[]).map((row) => ({ ...row }))
        : [];
    }
    return sqlite!
      .prepare(sql)
      .all(...args)
      .map((row) => ({ ...row })) as Item[];
  }
  const id = pool ? "INT AUTO_INCREMENT PRIMARY KEY" : "INTEGER PRIMARY KEY";
  const common = pool ? " DEFAULT CHARACTER SET utf8mb4" : "";
  for (const [name, cols] of Object.entries({
    canciones:
      "imagen MEDIUMTEXT NOT NULL, artista TEXT NOT NULL, cancion TEXT NOT NULL, charter TEXT NOT NULL, link_descarga TEXT NOT NULL",
    packs:
      "nombre TEXT NOT NULL, lista_canciones TEXT NOT NULL, descarga TEXT NOT NULL, imagen MEDIUMTEXT NOT NULL",
    descargas:
      "nombre TEXT NOT NULL, version TEXT NOT NULL, peso BIGINT NOT NULL, archivo VARCHAR(255) UNIQUE NOT NULL",
    ajustes: "clave VARCHAR(64) UNIQUE NOT NULL",
  })) {
    await query(
      "CREATE TABLE IF NOT EXISTS " +
        name +
        " (id " +
        id +
        ", " +
        cols +
        ")" +
        common,
    );
  }
  const insert = pool ? "INSERT IGNORE" : "INSERT OR IGNORE";
  const file = "GHMetallica_Customs_Manager.zip";
  const initial = await stat(path.join(downloads, file)).catch(() => null);
  if (
    initial &&
    !(await query("SELECT id FROM ajustes WHERE clave='inicial'")).length
  ) {
    await query(
      insert + " INTO descargas (nombre,version,peso,archivo) VALUES (?,?,?,?)",
      ["GHMetallica Customs Manager", "1.0.0", initial.size, file],
    );
    await query(insert + " INTO ajustes (clave) VALUES ('inicial')");
  }
  return query;
}
const shared = globalThis as typeof globalThis & {
  ghDB?: ReturnType<typeof init>;
};
export async function db() {
  return (shared.ghDB ??= init().catch((err) => {
    delete shared.ghDB;
    throw err;
  }));
}
export async function list(section: Section, limit?: 1 | 5) {
  return (await db())(
    "SELECT * FROM " +
      section +
      " ORDER BY id DESC" +
      (limit ? " LIMIT " + limit : ""),
  );
}
