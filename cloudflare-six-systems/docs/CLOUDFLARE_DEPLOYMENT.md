# Cloudflare deployment — complete setup

This suite uses **one Cloudflare Pages project** for the six frontend routes and **one Cloudflare Worker + one D1 database** for the shared API and data. This is deliberate: Cloudflare Pages currently documents a maximum of five Pages projects connected to the same repository, so six separate Pages projects from one monorepo would hit that limit. The six business systems remain separately navigable modules.

## A. Prerequisites

- Cloudflare account (Free plan to start).
- A Cloudflare account connected to the GitHub repository. Local Node.js installation is not required for the Git-connected deployment.
- GitHub repository containing this code.
- Cloudflare account subdomain available for `workers.dev`.

The deployment is run by Cloudflare Workers Builds from GitHub. You do not need to install Node.js or Wrangler locally for the hosted deployment.

## B. Connect the D1 database you already created

You already created `business-suite-db` in the Cloudflare dashboard. **Do not run `wrangler d1 create` again.**

The repository config is already set to your database ID:

```json
"database_name": "business-suite-db",
"database_id": "fc417304-75b5-41b0-aef1-7b3515205166",
"binding": "DB"
```

The Worker uses the binding name `DB` to access this database. If you ever recreate the D1 database, update the ID in `api/wrangler.jsonc` to the new ID.

## C. Register pending migrations automatically during deployment

You manually created the five application tables in the D1 Console. The migration file uses `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS`, so it will not replace or delete those tables or their existing data.

The `deploy:api` script now runs `wrangler d1 migrations apply --remote` first and only deploys the Worker if migrations succeed. This lets Cloudflare Workers Builds register the migration during the GitHub deployment; no local PowerShell command is required. If Wrangler reports a migration or schema error, stop and review the full error before proceeding. Do not drop the database.

## D. Deploy the API Worker

From the `cloudflare-six-systems` project folder:

```powershell
npm run deploy:api
```

The current connected Cloudflare Worker is named `business-suite-portal`. Its live URL is:

`https://business-suite-portal.himanshusehgal320.workers.dev`

The frontend configuration in `web/js/config.js` is already pointed to this URL. A direct request to the root `/` is not a website page; test the API using `/api/health` or `/api/meta`.

## E. Add the Worker secret

Add the secret in the Cloudflare dashboard:

1. Workers & Pages → select `business-suite-portal` → **Settings → Variables and Secrets**.
2. Click **Add** and choose type **Secret**.
3. Variable name: `TOKEN_PEPPER`.
4. Value: generate a unique random value of at least 48 bytes using a password manager or secure random generator. Do not reuse your GitHub/Cloudflare API token.
5. Click **Deploy**.

This is a Worker runtime secret, not the GitHub build API token. Never put its value in GitHub, `web/js/config.js`, Pages variables or frontend code.

Test the API by opening the Worker URL with `/api/health` appended. Expected response includes `"ok":true`.

## F. Frontend API URL

The GitHub `main` branch already points `web/js/config.js` to:

```js
window.BUSINESS_SUITE_CONFIG = {
  apiBase: "https://business-suite-portal.himanshusehgal320.workers.dev"
};
```

Do not add `/api` to the end; the frontend adds `/api/...` itself.

## G. Seed the first MIS account

After the migration and Worker secret are configured, the MIS bootstrap account must be created using the seed script against the remote D1 database. This script is not run automatically during every deployment; it is a one-time setup operation. Run it from a trusted local project checkout or a controlled CI one-off command. Do not paste a plain-text password into GitHub.

Initial credentials:

- Username: `MIS`
- Temporary password: `mis@123`

The script creates a salted PBKDF2 password hash and assigns the MIS role access to all six modules. It does not reset an existing MIS account because it uses `ON CONFLICT DO NOTHING`. The first login forces a password change; choose a new password of at least 12 characters.

To use a different initial login, set environment variables before running the script:

```powershell
$env:MIS_USERNAME="MIS"
$env:MIS_PASSWORD="Your-Long-Temporary-Password"
$env:MIS_DISPLAY_NAME="MIS Database Manager"
npm run seed:mis -- --remote
```

## H. Deploy the frontend to Cloudflare Pages

1. Open Cloudflare Dashboard → **Workers & Pages → Create application → Pages → Connect to Git**.
2. Select GitHub repository `Projects_Viewer` and production branch `main`.
3. Set the build configuration exactly as follows:

| Setting | Value |
|---|---|
| Project name | `business-suite-portal` (or another available Pages project name) |
| Production branch | `main` |
| Framework preset | `None` |
| Root directory | `cloudflare-six-systems` |
| Build command | `npm run build` |
| Build output directory | `dist` |

4. Save and deploy. The build script copies `web/` to `dist/`.
5. Copy the Pages URL Cloudflare gives you, for example `https://business-suite-portal.pages.dev`.

**Important:** The Pages site may not be able to call the API until you complete section I and add the exact Pages origin to Worker CORS settings.

No frontend environment variables are needed; the API URL is configured in `web/js/config.js`.

## I. Allow the Pages website to call the API (CORS)

After Pages has deployed and given you its URL:

1. Open `api/wrangler.jsonc` and add the exact Pages origin to `CORS_ORIGINS`. Include the scheme and hostname, without a trailing slash:

```json
"CORS_ORIGINS": "https://business-suite-portal.pages.dev,http://localhost:8787,http://127.0.0.1:8787"
```

Replace the example hostname with your actual Pages URL.
2. From the `cloudflare-six-systems` folder, redeploy the API:

```powershell
npm run deploy:api
```

3. Open the Pages URL and test the login screen. If the API URL in `web/js/config.js` is already set to your Worker URL, the app should connect. Otherwise update that file with the Worker URL from section F, commit and push it to `main`, then let Pages rebuild.

## J. Where to access each system

All routes live under the same Pages domain:

| System | Route |
|---|---|
| MIS Management | `/mis` |
| Task Delegation | `/tasks` |
| Inventory Management | `/inventory` |
| CRM & Leads | `/crm` |
| HR & Leave | `/hr` |
| Procurement | `/procurement` |
| Database Manager | `/database` |
| User Management | `/users` |
| Audit History | `/audit` |

The `_redirects` file provides single-page-app route fallback.

## K. Add more users and permissions

Sign in as MIS → **User Management → Add user**.

- `MIS`: all six applications, full CRUD, CSV tools, database manager and user management.
- `EDITOR`: create/update/delete in selected apps.
- `VIEWER`: read-only in selected apps.
- `SUPER_ADMIN`: system-wide rights; only an existing Super Admin can create another Super Admin.

All newly created accounts must change their temporary password on first sign-in.

## L. CSV import/export

1. Open the desired app/table.
2. Select **Export CSV** to get a correctly headed template.
3. Keep the `id` column for updates; remove/leave it blank for new rows.
4. Choose **Import CSV**, select the file and preview row count/columns.
5. Select `Upsert`, `Insert` or `Update` and confirm.
6. Inspect row-level errors and the Audit History screen.

A single import is limited to 100 data rows. Split bigger files before uploading. Export downloads up to 5,000 rows per run; use search filters to export a larger table in smaller batches.

## M. Local development

1. Keep the D1 ID configured in `api/wrangler.jsonc`.
2. Run API locally:

```powershell
npm run dev:api
```

3. For Pages local preview, build and run a static server on `dist/` (for example `npx wrangler pages dev dist`).
4. Set `CORS_ORIGINS` to the local Pages URL printed by Wrangler and add that exact origin to the Worker vars before local testing.

## N. Backup and recovery

- D1 Free includes limited Time Travel; treat it as short-term recovery, not the only backup.
- Export business tables regularly using the MIS CSV export screen.
- Store exports outside the same Cloudflare account (for example encrypted storage or a controlled backup repository).
- Test a restore into a separate D1 database before relying on backups.
- Never export the `users`, `sessions` or internal token data to a shared business CSV.

## O. Free plan notes

Cloudflare Free quotas can change. Current documented D1 Free limits include 10 databases per account, 500 MB per database, 5 GB aggregate D1 storage, 5 million rows read/day and 100,000 rows written/day. Workers Free currently has 100,000 requests/day and a 10 ms CPU time limit per invocation. Pages Free currently allows 500 builds/month and one build running at a time. The import cap of 100 rows is a deliberate conservative default; monitor Worker CPU and D1 usage before increasing it.

Official references:

- https://developers.cloudflare.com/pages/configuration/build-configuration/
- https://developers.cloudflare.com/pages/configuration/monorepos/
- https://developers.cloudflare.com/d1/platform/limits/
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/d1/reference/migrations/
