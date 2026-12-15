import mysql from "mysql2/promise";

import path from "node:path";
import { Item, Section } from "./catalog";

export const storage = path.resolve(
  /* turbopackIgnore: true */ process.env.STORAGE_DIR || "storage",
);
export const downloads = path.join(storage, "download");

const shared = globalThis as typeof globalThis & { ghPool?: mysql.Pool };

export function databasePool() {
  const url = process.env.DATABASE_URL;
  if (!url?.startsWith("mysql://")) {
    throw new Error("Configura DATABASE_URL para MySQL en .env.local");
  }

  return (shared.ghPool ??= mysql.createPool(url));
}

export async function db() {
  const pool = databasePool();
  return async function query(sql: string, args: (string | number)[] = []) {
    const [rows] = await pool.execute(sql, args);
    return Array.isArray(rows)
      ? (rows as Item[]).map((row) => ({ ...row }))
      : [];
  };
}

export async function list(section: Section, limit?: 1 | 5) {
  return (await db())(
    "SELECT * FROM " +
      section +
      " ORDER BY id DESC" +
      (limit ? " LIMIT " + limit : ""),
  );
}
