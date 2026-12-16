import { webcrypto } from "node:crypto";
import { spawnSync } from "node:child_process";

const username = process.env.MIS_USERNAME || "MIS";
const password = process.env.MIS_PASSWORD || "mis@123";
const displayName = (process.env.MIS_DISPLAY_NAME || "MIS Database Manager").trim();
const remote = process.argv.includes("--remote");
// The requested MIS bootstrap credential is a one-time exception. It is
// created with must_change_password=1 and must be replaced at first login.
// All other bootstrap passwords must be at least 12 characters.
const isRequestedBootstrap = username.toLowerCase() === "mis" && password === "mis@123";
if (password.length < 12 && !isRequestedBootstrap) {
  throw new Error("MIS_PASSWORD must contain at least 12 characters (the exact MIS/mis@123 bootstrap credential is the only exception).");
}
const crypto = webcrypto;
const salt = crypto.getRandomValues(new Uint8Array(16));
const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
const iterations = 100000;
const digest = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, 256);
const b64 = (bytes) => Buffer.from(bytes).toString("base64");
const hash = `pbkdf2$${iterations}$${b64(salt)}$${b64(digest)}`;
const esc = (value) => String(value).replaceAll("'", "''");
const userId = crypto.randomUUID();
const timestamp = new Date().toISOString();
const appIds = ["mis", "tasks", "inventory", "crm", "hr", "procurement"];
const sql = `INSERT INTO users (id, username, display_name, password_hash, role, must_change_password, active, created_at, updated_at)\n` +
  `VALUES ('${userId}', '${esc(username)}', '${esc(displayName)}', '${esc(hash)}', 'MIS', 1, 1, '${timestamp}', '${timestamp}')\n` +
  `ON CONFLICT(username) DO NOTHING;\n` +
  appIds.map((appId) => `INSERT OR IGNORE INTO user_app_access (user_id, app_id, access_level, created_at) SELECT id, '${appId}', 'edit', '${timestamp}' FROM users WHERE username = '${esc(username)}';`).join("\n");
const args = ["wrangler", "d1", "execute", "business-suite-db", remote ? "--remote" : "--local", "--command", sql, "--config", "api/wrangler.jsonc"];
const result = spawnSync(process.platform === "win32" ? "npx.cmd" : "npx", args, { stdio: "inherit", shell: process.platform === "win32" });
if (result.status !== 0) process.exit(result.status || 1);
console.log("\nMIS bootstrap command completed. Sign in once and immediately replace the temporary password (minimum 12 characters).");
console.log(`Username: ${username}`);
console.log(`Temporary password: ${password}`);
console.log("Password is stored as a salted PBKDF2 hash; this script does not put the plain password in the database.");
if (isRequestedBootstrap) console.warn("SECURITY WARNING: MIS/mis@123 is a short-lived bootstrap credential. Change it immediately after the first login.");
