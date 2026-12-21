import { api, jsonBody, getToken, setToken, getApiBase } from "./api.js";
import { APPS, appForRoute } from "./apps.js";
import { parseCsv, makeCsv, downloadText } from "./csv.js";

const appRoot = document.querySelector("#app");
const state = {
  user: null, metadata: null, activeApp: "mis", activeEntity: {}, records: [], total: 0,
  page: 1, pageSize: 50, search: "", busy: false, modal: null, users: [], logs: [], importFile: null
};

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const titleCase = (value) => String(value || "").replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());
const isAdmin = () => ["MIS", "SUPER_ADMIN"].includes(state.user?.role);
const activeAppDef = () => state.metadata?.applications?.find((item) => item.id === state.activeApp);
const activeEntityDef = () => activeAppDef()?.entities?.[state.activeEntity[state.activeApp]];
const appDef = (id) => state.metadata?.applications?.find((item) => item.id === id);
const entityIdFor = (appId) => state.activeEntity[appId] || Object.keys(appDef(appId)?.entities || {})[0];

function toast(message, kind = "info") {
  const region = document.querySelector("#toast-region");
  const item = document.createElement("div");
  item.className = `toast toast-${kind}`;
  item.textContent = message;
  region.append(item);
  window.setTimeout(() => item.remove(), 4200);
}

function setBusy(value) {
  state.busy = value;
  document.querySelectorAll("button[data-busy]").forEach((button) => { button.disabled = value; });
}

function route() { return (location.pathname || "/mis").replace(/\/$/, "") || "/mis"; }
function go(path) { history.pushState({}, "", path); state.page = 1; state.search = ""; render(); }

function loginScreen(error = "") {
  appRoot.innerHTML = `
    <main class="login-wrap">
      <section class="login-card">
        <div class="brand-lockup"><span class="brand-mark">B</span><div><strong>Business Suite</strong><small>One workspace. Six systems.</small></div></div>
        <div class="eyebrow">SECURE WORKSPACE</div>
        <h1>Welcome back</h1>
        <p class="muted">Sign in to access your business applications.</p>
        ${error ? `<div class="alert alert-danger">${esc(error)}</div>` : ""}
        <form id="login-form" class="form-stack">
          <label>Username<input name="username" autocomplete="username" required autofocus placeholder="Enter username" /></label>
          <label>Password<input name="password" type="password" autocomplete="current-password" required placeholder="Enter password" /></label>
          <button class="button button-primary button-full" type="submit">Sign in <span>→</span></button>
        </form>
        <div class="login-foot"><span class="status-dot"></span> Protected by role-based access</div>
        <div class="login-api">API: ${esc(getApiBase() || "Not configured")}</div>
      </section>
    </main>`;
  document.querySelector("#login-form")?.addEventListener("submit", doLogin);
}

async function doLogin(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const button = event.currentTarget.querySelector("button[type=submit]");
  button.disabled = true; button.textContent = "Signing in…";
  try {
    const result = await api("/api/auth/login", { method: "POST", body: jsonBody({ username: form.get("username"), password: form.get("password") }) });
    setToken(result.token); state.user = result.user;
    await loadMetadata();
    if (state.user.must_change_password) passwordModal(true);
    else go("/mis");
  } catch (error) { loginScreen(error.message); }
}

async function loadMetadata() {
  const [metadata, me] = await Promise.all([api("/api/meta"), api("/api/auth/me")]);
  state.metadata = metadata;
  state.user = me.user;
}

async function boot() {
  if (!getToken()) return loginScreen();
  appRoot.innerHTML = `<main class="boot-screen"><div class="boot-mark">B</div><p>Connecting to Business Suite…</p><small>Checking your secure session</small></main>`;
  try {
    await loadMetadata();
    await render();
  } catch (error) {
    setToken("");
    loginScreen(error.message);
  }
}

function shell(content, activeRoute = "") {
  const role = state.user.role.replaceAll("_", " ");
  const visibleApps = isAdmin() ? APPS : APPS.filter((app) => state.user.app_access?.some((item) => item.app_id === app.id));
  const appLinks = visibleApps.map((app) => `
    <a href="${app.route}" class="nav-link ${activeRoute === app.id ? "active" : ""}" data-nav="${app.route}">
      <span class="nav-icon">${app.icon}</span><span>${app.name}</span>
    </a>`).join("");
  const adminLinks = isAdmin() ? `
    <div class="nav-section-label">ADMINISTRATION</div>
    <a href="/database" class="nav-link ${activeRoute === "database" ? "active" : ""}" data-nav="/database"><span class="nav-icon">▤</span><span>Database Manager</span></a>
    <a href="/users" class="nav-link ${activeRoute === "users" ? "active" : ""}" data-nav="/users"><span class="nav-icon">♙</span><span>User Management</span></a>
    <a href="/audit" class="nav-link ${activeRoute === "audit" ? "active" : ""}" data-nav="/audit"><span class="nav-icon">◷</span><span>Audit History</span></a>` : "";
  return `
    <div class="app-layout">
      <aside class="sidebar" id="sidebar">
        <a class="brand-lockup sidebar-brand" href="/mis" data-nav="/mis"><span class="brand-mark">B</span><div><strong>Business Suite</strong><small>Management workspace</small></div></a>
        <div class="nav-section-label">WORKSPACE</div>
        <nav class="side-nav">${appLinks}${adminLinks}</nav>
        <div class="sidebar-bottom"><div class="help-chip"><span>i</span><div><strong>Need help?</strong><small>Contact your system admin</small></div></div><div class="sidebar-version">BUSINESS SUITE · 1.0.0</div></div>
      </aside>
      <main class="main-area">
        <header class="topbar"><button class="icon-button mobile-menu" data-action="menu" aria-label="Open navigation">☰</button><div class="breadcrumbs"><span>Workspace</span><b>/</b><strong>${esc(activeRoute === "database" ? "Database Manager" : activeRoute === "users" ? "User Management" : activeRoute === "audit" ? "Audit History" : (APPS.find((item) => item.id === activeRoute)?.name || "Dashboard"))}</strong></div><div class="topbar-right"><span class="role-pill">${esc(role)}</span><button class="user-chip" data-action="account"><span class="avatar">${esc((state.user.display_name || state.user.username).slice(0,1).toUpperCase())}</span><span class="user-chip-text"><strong>${esc(state.user.display_name || state.user.username)}</strong><small>${esc(state.user.username)}</small></span><span class="chevron">⌄</span></button></div></header>
        ${state.user.must_change_password ? `<div class="password-warning">Your account is using a temporary password. <button data-action="change-password">Change password now</button></div>` : ""}
        <div class="page-content">${content}</div>
      </main>
    </div>
    <div id="modal-root"></div>`;
}

function pageHeading(title, description, actions = "") {
  return `<div class="page-heading"><div><div class="eyebrow">BUSINESS WORKSPACE</div><h1>${esc(title)}</h1><p>${esc(description)}</p></div><div class="heading-actions">${actions}</div></div>`;
}

function statCard(label, value, hint, icon, accent = "blue") {
  return `<article class="stat-card"><div class="stat-top"><span>${esc(label)}</span><span class="stat-icon ${accent}">${icon}</span></div><div class="stat-value">${esc(value)}</div><div class="stat-hint">${esc(hint)}</div></article>`;
}

function emptyState(title, detail) {
  return `<div class="empty-state"><div class="empty-icon">▤</div><strong>${esc(title)}</strong><p>${esc(detail)}</p></div>`;
}

async function loadRecords() {
  const entityId = entityIdFor(state.activeApp);
  if (!entityId) { state.records = []; state.total = 0; return; }
  const params = new URLSearchParams({ app_id: state.activeApp, entity: entityId, page: String(state.page), page_size: String(state.pageSize) });
  if (state.search) params.set("search", state.search);
  const result = await api(`/api/records?${params}`);
  state.records = result.records; state.total = result.total;
}

function fieldCell(field, record) {
  const value = record[field.key];
  if (field.type === "number" && value !== "" && value !== null && value !== undefined) return esc(Number(value).toLocaleString());
  return esc(value || "—");
}

function renderRows(fields, records, canWrite) {
  if (!records.length) return `<tr><td colspan="${fields.length + (canWrite ? 1 : 0)}" class="no-rows">No records found. Add a record or import a CSV file.</td></tr>`;
  return records.map((record) => `<tr data-row-id="${esc(record.id)}">
    ${fields.map((field) => `<td data-label="${esc(field.label)}"><span>${fieldCell(field, record)}</span></td>`).join("")}
    ${canWrite ? `<td data-label="Actions" class="actions-cell"><div class="row-actions"><button class="table-action" data-action="edit" data-id="${esc(record.id)}">Edit</button><button class="table-action danger-text" data-action="delete" data-id="${esc(record.id)}">Delete</button></div></td>` : ""}
  </tr>`).join("");
}

function tableToolbar(appId, entityId, fields, canWrite) {
  const entities = Object.entries(appDef(appId)?.entities || {}).map(([id, def]) => `<option value="${esc(id)}" ${entityId === id ? "selected" : ""}>${esc(def.label)}</option>`).join("");
  return `<div class="table-toolbar"><div class="toolbar-left"><label class="select-wrap"><span class="sr-only">Choose table</span><select id="entity-select">${entities}</select><span>⌄</span></label><form id="search-form" class="search-box"><span>⌕</span><input name="search" value="${esc(state.search)}" placeholder="Search this table…" /><button type="submit">Search</button></form></div><div class="toolbar-right">
    ${canWrite ? `<button class="button button-secondary" data-action="import">↑ <span>Import CSV</span></button><button class="button button-primary" data-action="add">＋ <span>Add record</span></button>` : ""}
    <button class="button button-ghost" data-action="export">↓ <span>Export CSV</span></button>
  </div></div>`;
}

async function workspacePage(appId, databaseMode = false) {
  state.activeApp = appId;
  const app = appDef(appId);
  if (!app) return shell(emptyState("Application not found", "Choose an application from the navigation."), databaseMode ? "database" : appId);
  if (databaseMode && !isAdmin()) return shell(emptyState("Access denied", "The Database Manager is available to MIS and Super Admin users."), "database");
  let entityId = entityIdFor(appId);
  if (!entityId || !app.entities[entityId]) { entityId = Object.keys(app.entities)[0]; state.activeEntity[appId] = entityId; }
  const entity = app.entities[entityId];
  try { await loadRecords(); }
  catch (error) { return shell(`<div class="alert alert-danger">${esc(error.message)}</div>`, databaseMode ? "database" : appId); }
  const canWrite = isAdmin() || (state.user.role === "EDITOR" && state.user.app_access?.some((item) => item.app_id === appId && item.access_level === "edit"));
  const countText = state.total.toLocaleString();
  const statusCount = state.records.filter((item) => /pending|open|in progress|new/i.test(String(item.status || item.stage || ""))).length;
  const appSelect = databaseMode ? `<label class="database-app-select"><span>Application</span><select id="database-app-select">${APPS.map((item) => `<option value="${item.id}" ${item.id === appId ? "selected" : ""}>${esc(item.name)}</option>`).join("")}</select></label>` : "";
  const body = `
    ${pageHeading(databaseMode ? "Database Manager" : app.name, databaseMode ? "Manage approved business tables across all six applications. System and authentication tables are protected." : app.description, appSelect)}
    <section class="stats-grid">
      ${statCard("TOTAL RECORDS", countText, "Records in selected table", "▤", "blue")}
      ${statCard("VISIBLE NOW", state.records.length.toLocaleString(), `Page ${state.page} · ${state.pageSize} per page`, "◫", "violet")}
      ${statCard("NEEDS ATTENTION", statusCount.toLocaleString(), "Open / pending in this page", "◷", "amber")}
      ${statCard("ACCESS LEVEL", isAdmin() ? "Full CRUD" : state.user.role === "EDITOR" ? "Edit" : "Read only", "Based on assigned role", "⌑", "green")}
    </section>
    <section class="panel data-panel">
      <div class="panel-heading"><div><h2>${esc(entity.label)}</h2><p>${countText} records · ${esc(app.name)}</p></div><span class="table-tag">BUSINESS TABLE</span></div>
      ${tableToolbar(appId, entityId, entity.fields, canWrite)}
      <div class="table-meta"><span>Showing ${state.records.length ? ((state.page - 1) * state.pageSize + 1) : 0}–${Math.min(state.page * state.pageSize, state.total)} of ${state.total.toLocaleString()}</span><span>Updated records appear first</span></div>
      <div class="table-scroll"><table class="data-table"><thead><tr>${entity.fields.map((field) => `<th>${esc(field.label)}</th>`).join("")}${canWrite ? "<th>Actions</th>" : ""}</tr></thead><tbody>${renderRows(entity.fields, state.records, canWrite)}</tbody></table></div>
      <div class="pagination"><span>Page ${state.page} of ${Math.max(1, Math.ceil(state.total / state.pageSize))}</span><div><button class="button button-small button-ghost" data-action="prev-page" ${state.page <= 1 ? "disabled" : ""}>← Previous</button><button class="button button-small button-ghost" data-action="next-page" ${state.page * state.pageSize >= state.total ? "disabled" : ""}>Next →</button></div></div>
    </section>
    <div class="footnote">Changes are recorded in the audit history. CSV updates match existing rows by <code>id</code>.</div>`;
  return shell(body, databaseMode ? "database" : appId);
}

async function userPage() {
  if (!isAdmin()) return shell(emptyState("Access denied", "User Management is restricted to MIS and Super Admin users."), "users");
  try { const result = await api("/api/admin/users"); state.users = result.users; }
  catch (error) { return shell(`<div class="alert alert-danger">${esc(error.message)}</div>`, "users"); }
  const rows = state.users.map((user) => `<tr>
    <td data-label="User"><strong>${esc(user.display_name)}</strong><small class="cell-subtext">${esc(user.username)}</small></td>
    <td data-label="Role"><span class="role-pill">${esc(user.role.replaceAll("_", " "))}</span></td>
    <td data-label="Application Access">${user.role === "MIS" || user.role === "SUPER_ADMIN" ? "All six systems" : esc(user.apps.map((item) => APPS.find((app) => app.id === item.app_id)?.short || item.app_id).join(", "))}</td>
    <td data-label="Status"><span class="status-label ${user.active ? "status-active" : "status-inactive"}">${user.active ? "Active" : "Inactive"}</span></td>
    <td data-label="Password"><span class="status-label ${user.must_change_password ? "status-pending" : "status-active"}">${user.must_change_password ? "Change required" : "Set"}</span></td>
    <td data-label="Created">${esc(new Date(user.created_at).toLocaleDateString())}</td>
  </tr>`).join("");
  const body = `${pageHeading("User Management", "Create accounts and assign application-specific permissions.", `<button class="button button-primary" data-action="add-user">＋ Add user</button>`)}
    <section class="stats-grid">${statCard("TOTAL USERS", state.users.length, "Registered accounts", "♙", "blue")}${statCard("MIS / ADMINS", state.users.filter((u) => ["MIS", "SUPER_ADMIN"].includes(u.role)).length, "Privileged accounts", "⌑", "violet")}${statCard("EDITORS", state.users.filter((u) => u.role === "EDITOR").length, "Can change assigned data", "✎", "amber")}${statCard("VIEWERS", state.users.filter((u) => u.role === "VIEWER").length, "Read-only accounts", "◉", "green")}</section>
    <section class="panel data-panel"><div class="panel-heading"><div><h2>System users</h2><p>Passwords are never displayed in this list.</p></div></div><div class="table-scroll"><table class="data-table"><thead><tr><th>User</th><th>Role</th><th>Application Access</th><th>Status</th><th>Password</th><th>Created</th></tr></thead><tbody>${rows || `<tr><td colspan="6" class="no-rows">No users found.</td></tr>`}</tbody></table></div></section>`;
  return shell(body, "users");
}

async function auditPage() {
  if (!isAdmin()) return shell(emptyState("Access denied", "Audit History is restricted to MIS and Super Admin users."), "audit");
  try { state.logs = (await api("/api/admin/audit")).logs; }
  catch (error) { return shell(`<div class="alert alert-danger">${esc(error.message)}</div>`, "audit"); }
  const rows = state.logs.map((log) => `<tr><td data-label="Time">${esc(new Date(log.created_at).toLocaleString())}</td><td data-label="User">${esc(log.actor_username)}</td><td data-label="Application">${esc(log.app_id)}</td><td data-label="Table">${esc(log.entity)}</td><td data-label="Action"><span class="status-label status-pending">${esc(log.action)}</span></td><td data-label="Record ID"><code>${esc(log.record_id)}</code></td></tr>`).join("");
  return shell(`${pageHeading("Audit History", "Recent data changes, imports, account creation and sign-ins.")}
    <section class="panel data-panel"><div class="panel-heading"><div><h2>Latest activity</h2><p>Last 200 events</p></div><span class="table-tag">AUDIT LOG</span></div><div class="table-scroll"><table class="data-table"><thead><tr><th>Time</th><th>User</th><th>Application</th><th>Table</th><th>Action</th><th>Record ID</th></tr></thead><tbody>${rows || `<tr><td colspan="6" class="no-rows">No activity yet.</td></tr>`}</tbody></table></div></section>`, "audit");
}

async function render() {
  if (!state.user || !state.metadata) {
    loginScreen();
    return;
  }

  const current = route();
  let page;

  if (current === "/users") {
    page = await userPage();
  } else if (current === "/audit") {
    page = await auditPage();
  } else if (current === "/database") {
    const appId = state.databaseApp || "mis";
    page = await workspacePage(appId, true);
  } else {
    const app = appForRoute(current);
    page = await workspacePage(app.id, false);
  }

  // Page builders return HTML; mount it into the application root.
  // Without this assignment the static "Loading Business Suite..." shell
  // remains visible even after all API requests have completed.
  appRoot.innerHTML = page;
}

function fieldInput(field, value = "") {
  const required = field.required ? "required" : "";
  if (field.type === "textarea") return `<textarea name="${esc(field.key)}" ${required} rows="3">${esc(value)}</textarea>`;
  if (field.type === "select") return `<select name="${esc(field.key)}" ${required}><option value="">Select…</option>${(field.options || []).map((option) => `<option value="${esc(option)}" ${String(value) === option ? "selected" : ""}>${esc(option)}</option>`).join("")}</select>`;
  return `<input name="${esc(field.key)}" type="${esc(["text", "email", "tel", "date", "number"].includes(field.type) ? field.type : "text")}" value="${esc(value)}" ${field.type === "number" ? 'step="any"' : ""} ${required} />`;
}

function showModal(html) {
  const root = document.querySelector("#modal-root");
  if (root) root.innerHTML = html;
}
function closeModal() { const root = document.querySelector("#modal-root"); if (root) root.innerHTML = ""; }

function recordModal(record = null) {
  const app = activeAppDef(); const entityId = entityIdFor(state.activeApp); const entity = app?.entities?.[entityId];
  if (!entity) return;
  showModal(`<div class="modal-backdrop" data-action="modal-backdrop"><section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="record-modal-title">
    <div class="modal-heading"><div><div class="eyebrow">${record ? "UPDATE RECORD" : "NEW RECORD"}</div><h2 id="record-modal-title">${record ? "Edit " : "Add "}${esc(entity.label)}</h2></div><button class="icon-button" data-action="close-modal" aria-label="Close">×</button></div>
    <form id="record-form" class="modal-form"><div class="form-grid">${entity.fields.map((field) => `<label class="field-label ${field.type === "textarea" ? "field-wide" : ""}">${esc(field.label)}${field.required ? " *" : ""}${fieldInput(field, record?.[field.key] ?? "")}</label>`).join("")}</div>
      <div class="modal-actions"><button type="button" class="button button-secondary" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">${record ? "Save changes" : "Create record"}</button></div></form>
  </section></div>`);
  document.querySelector("#record-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget); const data = {};
    entity.fields.forEach((field) => { const value = form.get(field.key); data[field.key] = field.type === "number" && value !== "" ? Number(value) : value; });
    const payload = { app_id: state.activeApp, entity: entityId, data };
    try {
      if (record) await api(`/api/records/${record.id}`, { method: "PUT", body: jsonBody(payload) });
      else await api("/api/records", { method: "POST", body: jsonBody(payload) });
      closeModal(); toast(record ? "Record updated." : "Record created.", "success"); await render();
    } catch (error) { toast(error.message, "error"); }
  });
}

function importModal() {
  const entity = activeEntityDef();
  showModal(`<div class="modal-backdrop" data-action="modal-backdrop"><section class="modal-card" role="dialog" aria-modal="true"><div class="modal-heading"><div><div class="eyebrow">CSV DATA TRANSFER</div><h2>Import ${esc(entity.label)}</h2></div><button class="icon-button" data-action="close-modal">×</button></div>
    <div class="alert alert-info">Use the exported CSV header names. Keep the <code>id</code> column to update existing rows. Maximum 100 rows per upload.</div>
    <form id="import-form" class="modal-form"><label class="field-label">CSV file<input type="file" name="csv" accept=".csv,text/csv" required /></label><label class="field-label">Import mode<select name="mode"><option value="upsert">Upsert: update matching IDs; insert blank IDs</option><option value="insert">Insert: add new records</option><option value="update">Update: update matching IDs only</option></select></label><div id="csv-preview" class="csv-preview muted">Choose a CSV file to preview its rows.</div><div class="modal-actions"><button type="button" class="button button-secondary" data-action="close-modal">Cancel</button><button type="submit" class="button button-primary" disabled>Validate & import</button></div></form>
  </section></div>`);
  const fileInput = document.querySelector('#import-form input[type="file"]');
  fileInput?.addEventListener("change", async () => {
    const file = fileInput.files?.[0]; if (!file) return;
    try {
      const text = await file.text(); const rows = parseCsv(text);
      state.importFile = { name: file.name, rows };
      document.querySelector("#csv-preview").innerHTML = `<strong>${rows.length} data rows detected.</strong><p>Columns: ${esc(Object.keys(rows[0]).join(", "))}</p><p>${rows.length > 100 ? "Split this file into smaller files of 100 rows or fewer." : "Preview looks ready. Confirm the import to continue."}</p>`;
      document.querySelector('#import-form button[type="submit"]').disabled = rows.length > 100;
    } catch (error) { state.importFile = null; document.querySelector("#csv-preview").textContent = error.message; }
  });
  document.querySelector("#import-form")?.addEventListener("submit", async (event) => {
    event.preventDefault(); if (!state.importFile) return;
    const mode = new FormData(event.currentTarget).get("mode");
    const button = event.currentTarget.querySelector('button[type="submit"]'); button.disabled = true; button.textContent = "Importing…";
    try {
      const result = await api("/api/records/import", { method: "POST", body: jsonBody({ app_id: state.activeApp, entity: entityIdFor(state.activeApp), mode, rows: state.importFile.rows }) });
      closeModal(); toast(`Import complete: ${result.inserted} inserted, ${result.updated} updated, ${result.errors.length} errors.`, result.errors.length ? "warning" : "success");
      if (result.errors.length) showImportErrors(result.errors);
      await render();
    } catch (error) { button.disabled = false; button.textContent = "Validate & import"; toast(error.message, "error"); }
  });
}

function showImportErrors(errors) {
  showModal(`<div class="modal-backdrop"><section class="modal-card"><div class="modal-heading"><div><div class="eyebrow">IMPORT VALIDATION</div><h2>Rows needing attention</h2></div><button class="icon-button" data-action="close-modal">×</button></div><div class="import-errors">${errors.map((item) => `<div><strong>Row ${item.row}:</strong> ${esc(item.error)}</div>`).join("")}</div><div class="modal-actions"><button class="button button-primary" data-action="close-modal">Close</button></div></section></div>`);
}

async function exportCurrent() {
  const entity = activeEntityDef(); const app = activeAppDef();
  if (!entity) return;
  const all = []; let page = 1; const pageSize = 200;
  try {
    while (page <= 25) {
      const params = new URLSearchParams({ app_id: state.activeApp, entity: entityIdFor(state.activeApp), page: String(page), page_size: String(pageSize) });
      if (state.search) params.set("search", state.search);
      const result = await api(`/api/records?${params}`); all.push(...result.records);
      if (all.length >= result.total || result.records.length < pageSize) break;
      page++;
    }
    const csv = makeCsv(all, entity.fields);
    downloadText(`${state.activeApp}-${entityIdFor(state.activeApp)}-${new Date().toISOString().slice(0,10)}.csv`, csv);
    toast(`Exported ${all.length} records from ${entity.label}.`, "success");
    if (all.length < state.total && !state.search) toast("Export is capped at 5,000 rows per download. Export the remaining rows in smaller filtered batches.", "warning");
  } catch (error) { toast(error.message, "error"); }
}

function passwordModal(forced = false) {
  showModal(`<div class="modal-backdrop"><section class="modal-card modal-narrow" role="dialog" aria-modal="true"><div class="modal-heading"><div><div class="eyebrow">ACCOUNT SECURITY</div><h2>${forced ? "Set a new password" : "Change password"}</h2></div>${forced ? "" : `<button class="icon-button" data-action="close-modal">×</button>`}</div>
    ${forced ? `<div class="alert alert-warning">This is your temporary bootstrap password. You must change it before using the application.</div>` : ""}
    <form id="password-form" class="modal-form"><label class="field-label">Current password<input name="current_password" type="password" required /></label><label class="field-label">New password<input name="new_password" type="password" minlength="12" required /><small>Use at least 12 characters.</small></label><label class="field-label">Confirm new password<input name="confirm_password" type="password" minlength="12" required /></label><div class="modal-actions">${forced ? "" : `<button type="button" class="button button-secondary" data-action="close-modal">Cancel</button>`}<button class="button button-primary" type="submit">Update password</button></div></form>
  </section></div>`);
  document.querySelector("#password-form")?.addEventListener("submit", async (event) => {
    event.preventDefault(); const values = new FormData(event.currentTarget);
    if (values.get("new_password") !== values.get("confirm_password")) return toast("New password and confirmation do not match.", "error");
    try { await api("/api/auth/change-password", { method: "POST", body: jsonBody({ current_password: values.get("current_password"), new_password: values.get("new_password") }) }); state.user.must_change_password = false; closeModal(); toast("Password updated.", "success"); go("/mis"); }
    catch (error) { toast(error.message, "error"); }
  });
}

function addUserModal() {
  if (!isAdmin()) return;
  showModal(`<div class="modal-backdrop" data-action="modal-backdrop"><section class="modal-card" role="dialog" aria-modal="true"><div class="modal-heading"><div><div class="eyebrow">ACCESS CONTROL</div><h2>Create user</h2></div><button class="icon-button" data-action="close-modal">×</button></div>
    <form id="user-form" class="modal-form"><div class="form-grid"><label class="field-label">Username<input name="username" required minlength="3" maxlength="50" /></label><label class="field-label">Display name<input name="display_name" required maxlength="100" /></label><label class="field-label">Temporary password<input name="password" type="password" required minlength="12" /><small>At least 12 characters. User must change it after login.</small></label><label class="field-label">Role<select name="role"><option value="VIEWER">Viewer — read only</option><option value="EDITOR">Editor — CRUD in assigned apps</option><option value="MIS">MIS — all apps + database tools</option>${state.user.role === "SUPER_ADMIN" ? '<option value="SUPER_ADMIN">Super Admin</option>' : ""}</select></label></div>
      <div class="field-label">Application access</div><div class="app-check-grid">${APPS.map((app) => `<label class="check-option"><input type="checkbox" name="apps" value="${app.id}" checked /><span>${esc(app.name)}</span></label>`).join("")}</div>
      <div class="modal-actions"><button type="button" class="button button-secondary" data-action="close-modal">Cancel</button><button type="submit" class="button button-primary">Create account</button></div></form>
  </section></div>`);
  const roleSelect = document.querySelector('#user-form select[name="role"]');
  roleSelect?.addEventListener("change", () => { const disabled = ["MIS", "SUPER_ADMIN"].includes(roleSelect.value); document.querySelectorAll('#user-form input[name="apps"]').forEach((input) => { input.disabled = disabled; input.checked = true; }); });
  document.querySelector("#user-form")?.addEventListener("submit", async (event) => {
    event.preventDefault(); const values = new FormData(event.currentTarget);
    const body = { username: values.get("username"), display_name: values.get("display_name"), password: values.get("password"), role: values.get("role"), apps: values.getAll("apps") };
    try { await api("/api/admin/users", { method: "POST", body: jsonBody(body) }); closeModal(); toast("User created. Share the temporary password securely.", "success"); await render(); }
    catch (error) { toast(error.message, "error"); }
  });
}

async function handleAction(button) {
  const action = button.dataset.action;
  if (action === "menu") { document.querySelector("#sidebar")?.classList.toggle("sidebar-open"); return; }
  if (action === "account") { showModal(`<div class="modal-backdrop" data-action="modal-backdrop"><section class="modal-card modal-narrow"><div class="modal-heading"><div><div class="eyebrow">SIGNED IN</div><h2>${esc(state.user.display_name)}</h2></div><button class="icon-button" data-action="close-modal">×</button></div><p class="muted">${esc(state.user.username)} · ${esc(state.user.role.replaceAll("_", " "))}</p><div class="account-actions"><button class="button button-secondary button-full" data-action="change-password">Change password</button><button class="button button-danger button-full" data-action="logout">Sign out</button></div></section></div>`); return; }
  if (action === "logout") { try { await api("/api/auth/logout", { method: "POST" }); } catch {} setToken(""); state.user = null; state.metadata = null; closeModal(); loginScreen(); return; }
  if (action === "change-password") { passwordModal(false); return; }
  if (action === "close-modal") { closeModal(); return; }
  if (action === "add") { recordModal(); return; }
  if (action === "edit") { const record = state.records.find((item) => item.id === button.dataset.id); if (record) recordModal(record); return; }
  if (action === "delete") {
    const recordId = button.dataset.id;
    if (!confirm("Delete this record? This action cannot be undone.")) return;
    try { await api(`/api/records/${recordId}`, { method: "DELETE" }); toast("Record deleted.", "success"); await render(); }
    catch (error) { toast(error.message, "error"); }
    return;
  }
  if (action === "import") { importModal(); return; }
  if (action === "export") { await exportCurrent(); return; }
  if (action === "add-user") { addUserModal(); return; }
  if (action === "prev-page") { state.page = Math.max(1, state.page - 1); await render(); return; }
  if (action === "next-page") { state.page += 1; await render(); return; }
}

document.addEventListener("click", async (event) => {
  const nav = event.target.closest("[data-nav]");
  if (nav) { event.preventDefault(); go(nav.dataset.nav); document.querySelector("#sidebar")?.classList.remove("sidebar-open"); return; }
  const button = event.target.closest("[data-action]");
  if (button) {
    if (button.dataset.action === "modal-backdrop") { if (event.target === button) closeModal(); return; }
    await handleAction(button); return;
  }
});
document.addEventListener("change", async (event) => {
  if (event.target.id === "entity-select") { state.activeEntity[state.activeApp] = event.target.value; state.page = 1; state.search = ""; await render(); }
  if (event.target.id === "database-app-select") { state.databaseApp = event.target.value; state.page = 1; state.search = ""; await render(); }
});
document.addEventListener("submit", async (event) => {
  if (event.target.id === "search-form") { event.preventDefault(); state.search = new FormData(event.target).get("search").trim(); state.page = 1; await render(); }
});
window.addEventListener("popstate", render);

boot();
