import { randomBytes, pbkdf2Sync } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import env from "@next/env";
env.loadEnvConfig(process.cwd());
const dir = path.resolve(process.env.STORAGE_DIR || "storage");
mkdirSync(dir, { recursive: true });
const password = randomBytes(18).toString("base64url");
const salt = randomBytes(16).toString("hex");
const hash = pbkdf2Sync(password, salt, 600000, 32, "sha256").toString("hex");
writeFileSync(
  path.join(dir, "admin.json"),
  JSON.stringify({ salt, hash, key: randomBytes(32).toString("hex") }),
  { mode: 0o600 },
);
console.log("Usuario admin\nContraseña nueva", password);
