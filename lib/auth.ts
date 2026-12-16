import { createHmac, timingSafeEqual } from "node:crypto";
import { verifyPassword } from "./password";
import { cookies } from "next/headers";
import type { RowDataPacket, ResultSetHeader } from "mysql2";
import { databasePool } from "./db";

interface Admin extends RowDataPacket {
  salt: string;
  password_hash: string;
  clave_sesion: string;
}
async function account() {
  const [rows] = await databasePool().execute<Admin[]>(
    "SELECT salt, password_hash, clave_sesion FROM administradores WHERE usuario = ?",
    ["admin"],
  );
  return rows[0];
}

const sign = (expires: string, key: string) =>
  createHmac("sha256", key).update(expires).digest("hex");
const same = (a: string, b: string) =>
  Buffer.byteLength(a) === Buffer.byteLength(b) &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));
export async function signedIn() {
  const value = (await cookies()).get("gh_session")?.value;
  if (!value) return false;
  const [expires, sig, extra] = value.split(".");
  if (
    !sig ||
    extra !== undefined ||
    !/^\d{13}$/.test(expires) ||
    Number(expires) <= Date.now()
  )
    return false;
  const admin = await account();
  return !!admin && same(sig, sign(expires, admin.clave_sesion));
}
let failures = 0,
  until = 0;
export async function login(user: string, password: string, secure: boolean) {
  if (Date.now() < until) return false;
  const admin = await account();
  if (!admin) return false;
  const verified = await verifyPassword(
    password,
    admin.password_hash,
    admin.salt,
  );
  if (!verified || user !== "admin") {
    if (++failures >= 5) {
      until = Date.now() + 30000;
      failures = 0;
    }
    return false;
  }
  failures = 0;
  let key = admin.clave_sesion;
  if (verified.upgrade) {
    const [result] = await databasePool().execute<ResultSetHeader>(
      "UPDATE administradores SET password_hash=?, salt=?, clave_sesion=? WHERE usuario=? AND password_hash=? AND salt=? AND clave_sesion=?",
      [
        verified.hash,
        verified.salt,
        verified.key,
        user,
        admin.password_hash,
        admin.salt,
        admin.clave_sesion,
      ],
    );
    if (result.affectedRows !== 1) return false;
    key = verified.key;
  }
  const expires = String(Date.now() + 8 * 3600000);
  (await cookies()).set("gh_session", expires + "." + sign(expires, key), {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: "/",
    maxAge: 28800,
  });
  return true;
}
