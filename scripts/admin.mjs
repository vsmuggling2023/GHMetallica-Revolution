import { randomBytes, pbkdf2Sync } from "node:crypto";
import { writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import env from "@next/env";
import mysql from "mysql2/promise";

const password = randomBytes(18).toString("base64url");
const salt = randomBytes(16).toString("hex");
const hash = pbkdf2Sync(password, salt, 600000, 32, "sha256").toString("hex");
const key = randomBytes(32).toString("hex");
const sql =
  "INSERT INTO administradores (usuario, password_hash, salt, clave_sesion) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE password_hash = ?, salt = ?, clave_sesion = ?";
const values = ["admin", hash, salt, key, hash, salt, key];

async function reset() {
  if (process.argv.includes("--sql")) {
    const file = path.join(homedir(), "GHMetal-reset-" + Date.now() + ".sql");
    writeFileSync(file, mysql.format(sql, values) + ";\n", {
      flag: "wx",
      mode: 0o600,
    });
    console.log(
      "Ejecuta este SQL en la base de la web para aplicar el cambio",
      file,
    );
  } else {
    env.loadEnvConfig(process.cwd());
    if (!process.env.DATABASE_URL) throw Error();
    const db = await mysql.createConnection(process.env.DATABASE_URL);
    try {
      await db.execute(sql, values);
    } finally {
      await db.end();
    }
  }
  console.log("Usuario admin\nContraseña nueva", password);
}
reset().catch(() => {
  console.error(
    "No se pudo confirmar el cambio. Revisa DATABASE_URL y la tabla administradores.",
  );
  process.exitCode = 1;
});
