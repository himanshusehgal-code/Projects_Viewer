const APP_DEFINITIONS = [
  {
    id: "mis", name: "MIS Management", description: "Management information, reports and KPI registers.",
    entities: {
      reports: { label: "MIS Reports", fields: [
        { key: "report_name", label: "Report Name", type: "text", required: true },
        { key: "period", label: "Period", type: "text", required: true },
        { key: "owner", label: "Owner", type: "text" },
        { key: "status", label: "Status", type: "select", options: ["Draft", "In Review", "Published", "Archived"] },
        { key: "value", label: "Value", type: "number" },
        { key: "remarks", label: "Remarks", type: "textarea" }
      ] }
    }
  },
  {
    id: "tasks", name: "Task Delegation", description: "Assign work, monitor due dates and follow task status.",
    entities: {
      tasks: { label: "Tasks", fields: [
        { key: "title", label: "Task Title", type: "text", required: true },
        { key: "assigned_to", label: "Assigned To", type: "text", required: true },
        { key: "due_date", label: "Due Date", type: "date" },
        { key: "priority", label: "Priority", type: "select", options: ["Low", "Medium", "High", "Urgent"] },
        { key: "status", label: "Status", type: "select", options: ["Open", "In Progress", "Blocked", "Completed", "Cancelled"] },
        { key: "description", label: "Description", type: "textarea" }
      ] }
    }
  },
  {
    id: "inventory", name: "Inventory Management", description: "Maintain items, on-hand quantities and reorder thresholds.",
    entities: {
      items: { label: "Items", fields: [
        { key: "sku", label: "SKU", type: "text", required: true },
        { key: "item_name", label: "Item Name", type: "text", required: true },
        { key: "category", label: "Category", type: "text" },
        { key: "quantity", label: "Quantity", type: "number" },
        { key: "reorder_level", label: "Reorder Level", type: "number" },
        { key: "unit", label: "Unit", type: "text" },
        { key: "location", label: "Location", type: "text" }
      ] }
    }
  },
  {
    id: "crm", name: "CRM & Leads", description: "Manage companies, contacts, sources and sales pipeline.",
    entities: {
      leads: { label: "Leads", fields: [
        { key: "company", label: "Company", type: "text", required: true },
        { key: "contact_name", label: "Contact Name", type: "text" },
        { key: "email", label: "Email", type: "email" },
        { key: "phone", label: "Phone", type: "tel" },
        { key: "source", label: "Source", type: "text" },
        { key: "stage", label: "Stage", type: "select", options: ["New", "Contacted", "Qualified", "Proposal", "Won", "Lost"] },
        { key: "value", label: "Potential Value", type: "number" },
        { key: "next_follow_up", label: "Next Follow-up", type: "date" }
      ] }
    }
  },
  {
    id: "hr", name: "HR & Leave", description: "Employee master, leave requests and approval tracking.",
    entities: {
      employees: { label: "Employees", fields: [
        { key: "employee_code", label: "Employee Code", type: "text", required: true },
        { key: "name", label: "Employee Name", type: "text", required: true },
        { key: "department", label: "Department", type: "text" },
        { key: "email", label: "Email", type: "email" },
        { key: "mobile", label: "Mobile", type: "tel" },
        { key: "manager", label: "Manager", type: "text" },
        { key: "status", label: "Status", type: "select", options: ["Active", "On Leave", "Inactive"] }
      ] },
      leave_requests: { label: "Leave Requests", fields: [
        { key: "employee_code", label: "Employee Code", type: "text", required: true },
        { key: "employee_name", label: "Employee Name", type: "text", required: true },
        { key: "leave_type", label: "Leave Type", type: "select", options: ["Casual", "Sick", "Earned", "Unpaid", "Other"] },
        { key: "from_date", label: "From Date", type: "date", required: true },
        { key: "to_date", label: "To Date", type: "date", required: true },
        { key: "days", label: "Days", type: "number" },
        { key: "status", label: "Approval Status", type: "select", options: ["Pending", "Approved", "Rejected", "Cancelled"] },
        { key: "remarks", label: "Remarks", type: "textarea" }
      ] }
    }
  },
  {
    id: "procurement", name: "Procurement", description: "Purchase requests, suppliers and purchasing control.",
    entities: {
      purchase_requests: { label: "Purchase Requests", fields: [
        { key: "request_no", label: "Request No.", type: "text", required: true },
        { key: "requested_by", label: "Requested By", type: "text" },
        { key: "supplier", label: "Supplier", type: "text" },
        { key: "item_description", label: "Item / Description", type: "text", required: true },
        { key: "quantity", label: "Quantity", type: "number" },
        { key: "estimated_cost", label: "Estimated Cost", type: "number" },
        { key: "required_by", label: "Required By", type: "date" },
        { key: "status", label: "Status", type: "select", options: ["Draft", "Pending Approval", "Approved", "Ordered", "Received", "Rejected"] }
      ] },
      suppliers: { label: "Suppliers", fields: [
        { key: "supplier_code", label: "Supplier Code", type: "text", required: true },
        { key: "supplier_name", label: "Supplier Name", type: "text", required: true },
        { key: "contact_person", label: "Contact Person", type: "text" },
        { key: "email", label: "Email", type: "email" },
        { key: "phone", label: "Phone", type: "tel" },
        { key: "city", label: "City", type: "text" },
        { key: "status", label: "Status", type: "select", options: ["Active", "On Hold", "Inactive"] }
      ] }
    }
  }
];

const APP_MAP = new Map(APP_DEFINITIONS.map((app) => [app.id, app]));
const GLOBAL_ROLES = new Set(["SUPER_ADMIN", "MIS"]);
const SESSION_HOURS = 12;
const MAX_IMPORT_ROWS = 100;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extraHeaders }
  });
}

function nowIso() { return new Date().toISOString(); }
function uuid() { return crypto.randomUUID(); }
function appEntity(appId, entityId) {
  const app = APP_MAP.get(appId);
  if (!app || !app.entities[entityId]) return null;
  return { app, entity: app.entities[entityId] };
}
function b64(bytes) {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary);
}
function fromB64(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
function base64Url(bytes) {
  return b64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
// Session tokens contain 256 bits of cryptographic randomness. A plain SHA-256
// digest is sufficient for storing them; this avoids a separate TOKEN_PEPPER setup.
async function hashToken(token, env) {
  return sha256Hex(token);
}
async function verifyPassword(password, encoded) {
  const parts = String(encoded || "").split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 100000 || iterations > 100000) return false;
  const salt = fromB64(parts[2]);
  const expected = fromB64(parts[3]);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const actual = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, expected.length * 8));
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}
async function makePasswordHash(password, iterations = 100000) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const digest = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, 256);
  return `pbkdf2$${iterations}$${b64(salt)}$${b64(digest)}`;
}
async function readJson(request) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 1_500_000) throw new Error("Request body is too large.");
  return await request.json();
}
function safeUser(row) {
  return { id: row.id, username: row.username, display_name: row.display_name, role: row.role, must_change_password: Boolean(row.must_change_password), active: Boolean(row.active), created_at: row.created_at };
}
async function getSession(request, env) {
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token || token.length < 30) return null;
  const tokenHash = await hashToken(token, env);
  const row = await env.DB.prepare(`
    SELECT u.id, u.username, u.display_name, u.role, u.must_change_password, u.active,
           s.expires_at
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1
  `).bind(tokenHash, nowIso()).first();
  return row ? { ...row, must_change_password: Boolean(row.must_change_password) } : null;
}
async function audit(env, user, appId, entity, recordId, action, beforeData, afterData) {
  await env.DB.prepare(`INSERT INTO audit_logs
    (id, actor_id, actor_username, app_id, entity, record_id, action, before_json, after_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(uuid(), user.id, user.username, appId, entity, recordId, action,
      beforeData == null ? null : JSON.stringify(beforeData),
      afterData == null ? null : JSON.stringify(afterData), nowIso()).run();
}
async function getAccess(env, user, appId) {
  if (GLOBAL_ROLES.has(user.role)) return { read: true, write: true, admin: true };
  const row = await env.DB.prepare("SELECT access_level FROM user_app_access WHERE user_id = ? AND app_id = ?")
    .bind(user.id, appId).first();
  if (!row) return { read: false, write: false, admin: false };
  return { read: true, write: user.role === "EDITOR" && row.access_level === "edit", admin: false };
}
function normalizeData(entity, input, existing = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Record data must be an object.");
  const combined = { ...existing };
  for (const field of entity.fields) {
    if (Object.prototype.hasOwnProperty.call(input, field.key)) combined[field.key] = input[field.key];
  }
  const clean = {};
  for (const field of entity.fields) {
    let value = combined[field.key];
    if (value === undefined || value === null) value = "";
    if (field.type === "number") {
      if (value === "") clean[field.key] = "";
      else {
        const parsed = Number(value);
        if (!Number.isFinite(parsed)) throw new Error(`${field.label} must be a valid number.`);
        clean[field.key] = parsed;
      }
    } else {
      value = String(value).trim();
      if (value.length > 5000) throw new Error(`${field.label} is too long (maximum 5,000 characters).`);
      if (field.required && !value) throw new Error(`${field.label} is required.`);
      if (field.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error(`${field.label} is not a valid email address.`);
      if (field.options && value && !field.options.includes(value)) throw new Error(`${field.label} has an invalid option.`);
      clean[field.key] = value;
    }
  }
  return clean;
}
function publicMetadata() {
  return { applications: APP_DEFINITIONS };
}
async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();

  if (path === "/api/health" && method === "GET") return json({ ok: true, service: "business-suite-api", timestamp: nowIso() });
  if (path === "/api/meta" && method === "GET") return json(publicMetadata());

  if (path === "/api/auth/login" && method === "POST") {
    const body = await readJson(request);
    // Username matching is case-insensitive and ignores whitespace.
    // Passwords are intentionally NOT trimmed or lowercased: they remain case-sensitive.
    const username = String(body.username || "").toLowerCase().replace(/\s+/g, "");
    const password = String(body.password || "");
    if (!username || !password) return json({ error: "Enter username and password." }, 400);
    const user = await env.DB.prepare(
      "SELECT * FROM users WHERE LOWER(REPLACE(username, ' ', '')) = ? AND active = 1 LIMIT 1"
    ).bind(username).first();
    if (!user) return json({ error: "Invalid username or password." }, 401);
    let passwordMatches = false;
    try {
      passwordMatches = await verifyPassword(password, user.password_hash);
    } catch (error) {
      console.error("Login password verification failed:", error);
      return json({ error: "The stored password hash is invalid. Ask an administrator to reset this user's password." }, 500);
    }
    if (!passwordMatches) return json({ error: "Invalid username or password." }, 401);
    const token = base64Url(crypto.getRandomValues(new Uint8Array(32)));
    const tokenHash = await hashToken(token, env);
    const createdAt = nowIso();
    const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000).toISOString();
    await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
      .bind(tokenHash, user.id, expiresAt, createdAt).run();
    // Login must not fail because the optional audit write fails.
    try {
      await audit(env, user, "system", "users", user.id, "LOGIN", null, { username: user.username });
    } catch (auditError) {
      console.error("Login succeeded; audit write failed:", auditError);
    }
    return json({ token, user: safeUser(user), expires_at: expiresAt });
  }

  const user = await getSession(request, env);
  if (!user) return json({ error: "Your session has expired. Please sign in again." }, 401);

  if (path === "/api/auth/me" && method === "GET") {
    const access = await env.DB.prepare("SELECT app_id, access_level FROM user_app_access WHERE user_id = ?").bind(user.id).all();
    return json({ user: { ...safeUser(user), app_access: access.results || [] } });
  }
  if (path === "/api/auth/logout" && method === "POST") {
    const token = (request.headers.get("authorization") || "").slice(7).trim();
    const tokenHash = await hashToken(token, env);
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
    return json({ ok: true });
  }
  if (path === "/api/auth/change-password" && method === "POST") {
    const body = await readJson(request);
    const currentPassword = String(body.current_password || "");
    const newPassword = String(body.new_password || "");
    const existing = await env.DB.prepare("SELECT password_hash FROM users WHERE id = ?").bind(user.id).first();
    if (!existing || !(await verifyPassword(currentPassword, existing.password_hash))) return json({ error: "Current password is incorrect." }, 400);
    if (newPassword.length < 12) return json({ error: "Use at least 12 characters for the new password." }, 400);
    const hash = await makePasswordHash(newPassword);
    await env.DB.prepare("UPDATE users SET password_hash = ?, must_change_password = 0, updated_at = ? WHERE id = ?")
      .bind(hash, nowIso(), user.id).run();
    await audit(env, user, "system", "users", user.id, "PASSWORD_CHANGE", null, { changed: true });
    return json({ ok: true });
  }

  if (path === "/api/admin/tables" && method === "GET") {
    if (!GLOBAL_ROLES.has(user.role)) return json({ error: "Administrator access is required." }, 403);
    return json({ tables: APP_DEFINITIONS.flatMap((app) => Object.entries(app.entities).map(([id, entity]) => ({ app_id: app.id, app_name: app.name, entity: id, label: entity.label, fields: entity.fields }))) });
  }

  if (path === "/api/admin/users" && method === "GET") {
    if (!GLOBAL_ROLES.has(user.role)) return json({ error: "Administrator access is required." }, 403);
    const result = await env.DB.prepare("SELECT id, username, display_name, role, active, must_change_password, created_at FROM users ORDER BY created_at DESC LIMIT 200").all();
    const access = await env.DB.prepare("SELECT user_id, app_id, access_level FROM user_app_access").all();
    return json({ users: (result.results || []).map((row) => ({ ...safeUser(row), apps: (access.results || []).filter((item) => item.user_id === row.id).map((item) => ({ app_id: item.app_id, access_level: item.access_level })) })) });
  }
  if (path === "/api/admin/users" && method === "POST") {
    if (!GLOBAL_ROLES.has(user.role)) return json({ error: "Administrator access is required." }, 403);
    const body = await readJson(request);
    const username = String(body.username || "").trim();
    const displayName = String(body.display_name || "").trim();
    const password = String(body.password || "");
    const role = String(body.role || "VIEWER").toUpperCase();
    const apps = Array.isArray(body.apps) ? [...new Set(body.apps.map(String))] : [];
    if (!/^[a-zA-Z0-9._-]{3,50}$/.test(username)) return json({ error: "Username must be 3–50 letters, numbers, dots, underscores or hyphens." }, 400);
    if (!displayName || displayName.length > 100) return json({ error: "Enter a display name (maximum 100 characters)." }, 400);
    if (password.length < 12) return json({ error: "Temporary password must contain at least 12 characters." }, 400);
    if (!["SUPER_ADMIN", "MIS", "EDITOR", "VIEWER"].includes(role)) return json({ error: "Invalid user role." }, 400);
    if (role === "SUPER_ADMIN" && user.role !== "SUPER_ADMIN") return json({ error: "Only a Super Admin can create another Super Admin." }, 403);
    if (role !== "MIS" && role !== "SUPER_ADMIN" && (apps.length === 0 || apps.some((id) => !APP_MAP.has(id)))) return json({ error: "Select at least one valid application." }, 400);
    const id = uuid();
    const createdAt = nowIso();
    const passwordHash = await makePasswordHash(password);
    const statements = [env.DB.prepare(`INSERT INTO users (id, username, display_name, password_hash, role, must_change_password, active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 1, 1, ?, ?)`)
      .bind(id, username, displayName, passwordHash, role, createdAt, createdAt)];
    const appIds = GLOBAL_ROLES.has(role) ? APP_DEFINITIONS.map((app) => app.id) : apps;
    for (const appId of appIds) statements.push(env.DB.prepare("INSERT INTO user_app_access (user_id, app_id, access_level, created_at) VALUES (?, ?, ?, ?)")
      .bind(id, appId, role === "EDITOR" ? "edit" : "view", createdAt));
    try { await env.DB.batch(statements); }
    catch (error) { if (String(error).includes("UNIQUE")) return json({ error: "That username already exists." }, 409); throw error; }
    await audit(env, user, "system", "users", id, "USER_CREATE", null, { username, role, apps: appIds });
    return json({ ok: true, id }, 201);
  }

  if (path === "/api/admin/audit" && method === "GET") {
    if (!GLOBAL_ROLES.has(user.role)) return json({ error: "Administrator access is required." }, 403);
    const result = await env.DB.prepare(`SELECT id, actor_username, app_id, entity, record_id, action, created_at
      FROM audit_logs ORDER BY created_at DESC LIMIT 200`).all();
    return json({ logs: result.results || [] });
  }

  if (path === "/api/records" && method === "GET") {
    const appId = url.searchParams.get("app_id") || "";
    const entityId = url.searchParams.get("entity") || "";
    const found = appEntity(appId, entityId);
    if (!found) return json({ error: "Unknown application table." }, 404);
    const access = await getAccess(env, user, appId);
    if (!access.read) return json({ error: "You do not have access to this application." }, 403);
    const page = Math.max(1, Number(url.searchParams.get("page") || 1));
    const pageSize = Math.min(200, Math.max(1, Number(url.searchParams.get("page_size") || 50)));
    const search = String(url.searchParams.get("search") || "").trim().slice(0, 100);
    const where = search ? " AND data_json LIKE ?" : "";
    const bindings = search ? [appId, entityId, `%${search}%`] : [appId, entityId];
    const count = await env.DB.prepare(`SELECT COUNT(*) AS total FROM app_records WHERE app_id = ? AND entity = ?${where}`).bind(...bindings).first();
    const rows = await env.DB.prepare(`SELECT id, data_json, created_by, updated_by, created_at, updated_at
      FROM app_records WHERE app_id = ? AND entity = ?${where}
      ORDER BY updated_at DESC LIMIT ? OFFSET ?`)
      .bind(...bindings, pageSize, (page - 1) * pageSize).all();
    return json({ records: (rows.results || []).map((row) => ({ id: row.id, ...JSON.parse(row.data_json), created_at: row.created_at, updated_at: row.updated_at })), total: Number(count?.total || 0), page, page_size: pageSize });
  }

  if (path === "/api/records/import" && method === "POST") {
    const body = await readJson(request);
    const appId = String(body.app_id || "");
    const entityId = String(body.entity || "");
    const mode = String(body.mode || "upsert");
    const rows = body.rows;
    const found = appEntity(appId, entityId);
    if (!found) return json({ error: "Unknown application table." }, 404);
    const access = await getAccess(env, user, appId);
    if (!access.write) return json({ error: "You have read-only access." }, 403);
    if (!["insert", "update", "upsert"].includes(mode)) return json({ error: "Invalid import mode." }, 400);
    if (!Array.isArray(rows) || rows.length === 0) return json({ error: "The CSV has no data rows." }, 400);
    if (rows.length > MAX_IMPORT_ROWS) return json({ error: `Import is limited to ${MAX_IMPORT_ROWS} rows per upload.` }, 400);
    const { entity } = found;
    const errors = [];
    const normalized = rows.map((row, index) => {
      try {
        if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("Invalid row.");
        const id = String(row.id || "").trim();
        if (mode === "update" && !id) throw new Error("Update mode requires an id column value.");
        return { rowNumber: index + 2, id: id || null, input: row };
      } catch (error) { errors.push({ row: index + 2, error: error.message }); return null; }
    }).filter(Boolean);

    const existingById = new Map();
    const ids = normalized.map((item) => item.id).filter(Boolean);
    for (let offset = 0; offset < ids.length; offset += 80) {
      const chunk = ids.slice(offset, offset + 80);
      if (!chunk.length) continue;
      const placeholders = chunk.map(() => "?").join(",");
      const result = await env.DB.prepare(`SELECT id, data_json, created_at FROM app_records WHERE app_id = ? AND entity = ? AND id IN (${placeholders})`)
        .bind(appId, entityId, ...chunk).all();
      for (const record of (result.results || [])) existingById.set(record.id, record);
    }

    const statements = [];
    let inserted = 0;
    let updated = 0;
    for (const item of normalized) {
      try {
        const existing = item.id ? existingById.get(item.id) : null;
        if (mode === "insert" && existing) throw new Error("This id already exists. Use Upsert or leave id blank.");
        if (mode === "update" && !existing) throw new Error("No matching record found for this id.");
        if (mode === "upsert" && item.id && !existing) throw new Error("No matching record found for this id. Leave id blank to insert a new row.");
        const before = existing ? JSON.parse(existing.data_json) : null;
        const data = normalizeData(entity, item.input, before || {});
        const recordId = existing ? item.id : (mode === "insert" && item.id ? item.id : uuid());
        const timestamp = nowIso();
        if (existing) {
          statements.push(env.DB.prepare(`UPDATE app_records SET data_json = ?, updated_by = ?, updated_at = ? WHERE id = ? AND app_id = ? AND entity = ?`)
            .bind(JSON.stringify(data), user.id, timestamp, recordId, appId, entityId));
          updated++;
        } else {
          statements.push(env.DB.prepare(`INSERT INTO app_records (id, app_id, entity, data_json, created_by, updated_by, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
            .bind(recordId, appId, entityId, JSON.stringify(data), user.id, user.id, timestamp, timestamp));
          inserted++;
        }
        statements.push(env.DB.prepare(`INSERT INTO audit_logs (id, actor_id, actor_username, app_id, entity, record_id, action, before_json, after_json, created_at)
          VALUES (?, ?, ?, ?, ?, ?, 'IMPORT', ?, ?, ?)`)
          .bind(uuid(), user.id, user.username, appId, entityId, recordId, before == null ? null : JSON.stringify(before), JSON.stringify(data), timestamp));
      } catch (error) { errors.push({ row: item.rowNumber, error: error.message }); }
    }
    if (statements.length) await env.DB.batch(statements);
    return json({ ok: true, inserted, updated, errors, processed: inserted + updated, limit: MAX_IMPORT_ROWS });
  }

  if (path === "/api/records" && method === "POST") {
    const body = await readJson(request);
    const appId = String(body.app_id || "");
    const entityId = String(body.entity || "");
    const found = appEntity(appId, entityId);
    if (!found) return json({ error: "Unknown application table." }, 404);
    const access = await getAccess(env, user, appId);
    if (!access.write) return json({ error: "You have read-only access." }, 403);
    const data = normalizeData(found.entity, body.data || {});
    const id = uuid();
    const timestamp = nowIso();
    await env.DB.prepare(`INSERT INTO app_records (id, app_id, entity, data_json, created_by, updated_by, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(id, appId, entityId, JSON.stringify(data), user.id, user.id, timestamp, timestamp).run();
    await audit(env, user, appId, entityId, id, "CREATE", null, data);
    return json({ ok: true, id }, 201);
  }

  const recordMatch = path.match(/^\/api\/records\/([a-f0-9-]{36})$/i);
  if (recordMatch && ["PUT", "DELETE"].includes(method)) {
    const id = recordMatch[1];
    const existing = await env.DB.prepare("SELECT id, app_id, entity, data_json FROM app_records WHERE id = ?").bind(id).first();
    if (!existing) return json({ error: "Record not found." }, 404);
    const access = await getAccess(env, user, existing.app_id);
    if (!access.write) return json({ error: "You have read-only access." }, 403);
    if (method === "DELETE") {
      const before = JSON.parse(existing.data_json);
      await env.DB.prepare("DELETE FROM app_records WHERE id = ?").bind(id).run();
      await audit(env, user, existing.app_id, existing.entity, id, "DELETE", before, null);
      return json({ ok: true });
    }
    const body = await readJson(request);
    if (body.app_id !== existing.app_id || body.entity !== existing.entity) return json({ error: "Record context does not match." }, 400);
    const before = JSON.parse(existing.data_json);
    const data = normalizeData(appEntity(existing.app_id, existing.entity).entity, body.data || {}, before);
    const timestamp = nowIso();
    await env.DB.prepare("UPDATE app_records SET data_json = ?, updated_by = ?, updated_at = ? WHERE id = ?")
      .bind(JSON.stringify(data), user.id, timestamp, id).run();
    await audit(env, user, existing.app_id, existing.entity, id, "UPDATE", before, data);
    return json({ ok: true });
  }

  return json({ error: "Endpoint not found." }, 404);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const configured = String(env.CORS_ORIGINS || "").split(",").map((value) => value.trim()).filter(Boolean);
    let originHost = "";
    try { originHost = origin ? new URL(origin).hostname.toLowerCase() : ""; } catch {}
    // Allow the production Pages domain and its unique deployment-preview subdomains.
    // Do not use a wildcard: unrelated sites remain blocked.
    const isBusinessSuitePagesOrigin =
      originHost === "projects-viewer.pages.dev" ||
      originHost.endsWith(".projects-viewer.pages.dev");
    const allowed = configured.includes(origin) || isBusinessSuitePagesOrigin ||
      (env.ENVIRONMENT === "development" && origin.startsWith("http://localhost:"));
    const cors = {
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    };
    if (allowed) cors["Access-Control-Allow-Origin"] = origin;
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (origin && !allowed) return json({ error: "This website origin is not allowed. Add it to CORS_ORIGINS in the Worker configuration." }, 403);
    try {
      const response = await handleApi(request, env);
      const headers = new Headers(response.headers);
      for (const [key, value] of Object.entries(cors)) headers.set(key, value);
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected server error.";
      const response = json({ error: message }, 500);
      const headers = new Headers(response.headers);
      for (const [key, value] of Object.entries(cors)) headers.set(key, value);
      return new Response(response.body, { status: 500, headers });
    }
  }
};
