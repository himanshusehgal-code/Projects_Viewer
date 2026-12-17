import { webcrypto } from "node:crypto";
import { spawnSync } from "node:child_process";

// Safely reset an EXISTING MIS user's password without storing plaintext in D1.
// Usage (PowerShell):
//   $env:MIS_PASSWORD = "A-new-strong-password"
//   node scripts/reset-mis-password.mjs --remote
// The password must be at least 12 characters. It is salted and PBKDF2-hashed
// with 100,000 iterations to match the Cloudflare Worker WebCrypto limit.

const username = String(process.env.MIS_USERNAME || "MIS").toLowerCase().replace(/\\s+/g, "");
const password = String(process.env.MIS_PASSWORD || "");
if (!password || password.length < 12) {
  throw new Error("Set MIS_PASSWORD to a new password of at least 12 characters before running this script.");
}
const remote = process.argv.includes("--remote");
const salt = webcrypto.getRandomValues(new Uint8Array(16));
const key = await webcrypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
const iterations = 100000;
const digest = await webcrypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, 256);
const b64 = (bytes) => Buffer.from(bytes).toString("base64");
const hash = `pbkdf2$${iterations}$${b64(salt)}$${b64(digest)}`;
const esc = (value) => String(value).replaceAll("'", "''");
const sql = `UPDATE users
SET password_hash = '${esc(hash)}',
    must_change_password = 1,
    active = 1,
    updated_at = '${new Date().toISOString()}'
WHERE LOWER(REPLACE(username, ' ', '')) = '${esc(username)}';
SELECT changes() AS updated_rows;`;
const args = ["wrangler", "d1", "execute", "business-suite-db", remote ? "--remote" : "--local", "--command", sql, "--config", "api/wrangler.jsonc"];
const result = spawnSync(process.platform === "win32" ? "npx.cmd" : "npx", args, { stdio: "inherit", shell: process.platform === "win32" });
if (result.status !== 0) process.exit(result.status || 1);
console.log("\\nMIS password reset command completed. Confirm updated_rows is 1 in the output.");
console.log("The password was stored as a salted PBKDF2 hash, not plaintext.");
console.log("Clear the MIS_PASSWORD environment variable after this command.");
