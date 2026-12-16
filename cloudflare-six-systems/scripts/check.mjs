import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
const root = resolve(import.meta.dirname, "..");
const required = ["api/index.js", "api/wrangler.jsonc", "api/migrations/0001_initial_schema.sql", "web/index.html", "web/js/main.js", "web/js/api.js", "web/css/styles.css", "web/_redirects", "docs/CLOUDFLARE_DEPLOYMENT.md"];
for (const file of required) await access(resolve(root, file));
const jsFiles = ["api/index.js", "scripts/build.mjs", "scripts/seed-mis.mjs", "scripts/check.mjs", "web/js/main.js", "web/js/api.js", "web/js/apps.js", "web/js/csv.js", "web/js/config.js"];
for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ["--check", resolve(root, file)], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status || 1);
}
const config = await readFile(resolve(root, "web/js/config.js"), "utf8");
if (!config.includes("YOUR-WORKER-SUBDOMAIN")) throw new Error("Expected API URL placeholder is missing.");
console.log(`\nStatic validation passed (${required.length} required files, ${jsFiles.length} JavaScript syntax checks).`);
