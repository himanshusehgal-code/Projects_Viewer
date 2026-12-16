# Cloudflare Six Systems Suite

A mobile-responsive business application suite containing six modules:

1. MIS & reporting
2. Task delegation
3. Inventory management
4. CRM & lead management
5. HR & leave management
6. Procurement management

All six systems share one responsive web shell, one Cloudflare Worker API and one Cloudflare D1 database. They are separate routes in one Cloudflare Pages project:

- `/mis`
- `/tasks`
- `/inventory`
- `/crm`
- `/hr`
- `/procurement`
- `/database` (MIS / Super Admin only)
- `/users` (MIS / Super Admin only)
- `/audit` (MIS / Super Admin only)

## Important design/security notes

- D1 is SQLite-compatible persistent storage. Do not store a `.sqlite` file in the Pages output directory.
- The Database Manager exposes approved business tables (logical datasets) and their CRUD/CSV operations. It does **not** expose arbitrary SQL or internal authentication/session tables to the browser.
- User passwords are PBKDF2-SHA-256 hashes with unique random salts using 100,000 iterations (the supported Cloudflare Workers WebCrypto limit). The API stores only hashed bearer-session tokens.
- The initial MIS account is created by a local seed script. Its first password is `mis@123` and it is forced to change it after the first login. Do not reuse this password elsewhere.
- Set a strong `TOKEN_PEPPER` Worker secret before deployment.
- CSV import supports insert, update-by-ID and upsert-by-ID. Preview the file before confirming. Each upload is limited to 100 rows to fit the Cloudflare Free D1/Worker constraints; split larger files.
- D1 Time Travel is not a substitute for independent exports. Schedule regular exports/backups.

## Local setup

Requirements: Node.js 20+ and a Cloudflare account.

```bash
npm install
npm run build
npm run check
```

The Pages output is `dist/`. For local frontend-only preview, run any static server against `dist/` and configure `web/js/config.js` with your local API address.

## Cloudflare setup

The repository is a monorepo; configure Cloudflare Pages Root directory as `cloudflare-six-systems` (not the repository root). Follow [`docs/CLOUDFLARE_DEPLOYMENT.md`](docs/CLOUDFLARE_DEPLOYMENT.md) for Cloudflare and [`docs/GITHUB_SETUP.md`](docs/GITHUB_SETUP.md) for pushing to a new GitHub repository. Create one D1 database, apply migrations, set the Worker secret, deploy the API, update `web/js/config.js` with the Worker URL, then deploy Pages.

## Initial MIS account

After applying the D1 migration:

```bash
npm run seed:mis -- --remote
```

Default username: `MIS`

Default temporary password: `mis@123`

The exact requested `MIS` / `mis@123` credential is allowed only as a one-time bootstrap exception and is forced to change at first login. Any other configured bootstrap password must be at least 12 characters. Override before running the script with `MIS_USERNAME`, `MIS_PASSWORD`, and `MIS_DISPLAY_NAME`. The default exists only to bootstrap the first login; change it immediately in the app.

## Roles

- `SUPER_ADMIN`: full system and user administration.
- `MIS`: full CRUD, CSV import/export and audit access across all six systems; can create users.
- `EDITOR`: CRUD only in the applications assigned by MIS.
- `VIEWER`: read-only access in assigned applications.

## CSV format

Exports contain `id`, `created_at`, `updated_at`, followed by the entity's field keys. To update a row, retain its `id`. Leave `id` blank to create a new row in **Upsert** mode. `Update` mode requires IDs. `Insert` mode always creates new records.

## Data model

Business rows are stored in `app_records` with `app_id`, `entity`, a generated `id`, JSON data and audit metadata. Approved entity definitions are declared in `api/index.js` and returned by `/api/meta`. This provides a secure browser-based table manager without allowing a user to issue raw SQL against system tables.
