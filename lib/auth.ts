import { createHmac, pbkdf2, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { storage } from "./db";
const account = async () =>
  JSON.parse(await readFile(path.join(storage, "admin.json"), "utf8"));
const sign = (expires: string, key: string) =>
  createHmac("sha256", key).update(expires).digest("hex");
const same = (a: string, b: string) =>
  Buffer.byteLength(a) === Buffer.byteLength(b) &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));
export async function signedIn() {
  const value = (await cookies()).get("gh_session")?.value;
  if (!value) return false;
  const [expires, sig] = value.split(".");
  return (
    Number(expires) > Date.now() &&
    !!sig &&
    same(sig, sign(expires, (await account()).key))
  );
}
let failures = 0,
  until = 0;
export async function login(user: string, password: string, secure: boolean) {
  if (Date.now() < until) return false;
  const { salt, hash, key } = await account();
  const check = await promisify(pbkdf2)(password, salt, 600000, 32, "sha256");
  if (!same(check.toString("hex"), hash) || user !== "admin") {
    if (++failures >= 5) {
      until = Date.now() + 30000;
      failures = 0;
    }
    return false;
  }
  failures = 0;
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
