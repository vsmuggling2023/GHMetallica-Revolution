import { test } from "node:test";
import { strict as assert } from "node:assert";
import { createHash, randomBytes } from "node:crypto";
import { verifyPassword } from "../lib/password.ts";
test("Manual SHA2 reset, rejection and subsequent PBKDF2 login", async () => {
  const password = "á " + randomBytes(24).toString("hex") + " ";
  const hash = createHash("sha256")
    .update(password)
    .digest("hex")
    .toUpperCase();
  const salt = randomBytes(16).toString("hex");
  assert.equal(await verifyPassword("wrong", hash, salt), null);
  const result = await verifyPassword(password, hash, salt);
  assert.ok(result?.upgrade);
  assert.notEqual(result.salt, salt);
  assert.equal(result.key.length, 64);
  assert.deepEqual(await verifyPassword(password, result.hash, result.salt), {
    upgrade: false,
  });
  assert.equal(await verifyPassword("wrong", result.hash, result.salt), null);
});
