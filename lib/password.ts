import { createHash, pbkdf2, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(pbkdf2);

export async function verifyPassword(
  password: string,
  hash: string,
  salt: string,
) {
  if (!password || !/^[a-f0-9]{64}$/i.test(hash)) return null;
  const stored = Buffer.from(hash, "hex");
  const current = await derive(password, salt, 600000, 32, "sha256");
  if (timingSafeEqual(current, stored)) return { upgrade: false as const };
  // Manual SHA2(password, 256) resets in phpMyAdmin are upgraded on first login.
  const legacy = createHash("sha256").update(password, "utf8").digest();
  if (!timingSafeEqual(legacy, stored)) return null;
  const nextSalt = randomBytes(16).toString("hex");
  const nextHash = await derive(password, nextSalt, 600000, 32, "sha256");
  return {
    upgrade: true as const,
    salt: nextSalt,
    hash: nextHash.toString("hex"),
    key: randomBytes(32).toString("hex"),
  };
}
