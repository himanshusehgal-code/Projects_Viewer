const TOKEN_KEY = "business_suite_token";
const apiBase = String(window.BUSINESS_SUITE_CONFIG?.apiBase || "").replace(/\/$/, "");

export function getToken() { return sessionStorage.getItem(TOKEN_KEY) || ""; }
export function setToken(token) { if (token) sessionStorage.setItem(TOKEN_KEY, token); else sessionStorage.removeItem(TOKEN_KEY); }
export function getApiBase() { return apiBase; }

export async function api(path, options = {}) {
  if (!apiBase || apiBase.includes("YOUR-WORKER-SUBDOMAIN")) throw new Error("API URL is not configured. Update web/js/config.js with your Worker URL.");
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let response;
  try {
    response = await fetch(`${apiBase}${path}`, { ...options, headers, mode: "cors" });
  } catch {
    throw new Error("Cannot reach the API. Check the Worker URL, CORS_ORIGINS and Cloudflare deployment status.");
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && path !== "/api/auth/login") setToken("");
    throw new Error(body.error || `Request failed (${response.status}).`);
  }
  return body;
}

export function jsonBody(data) { return JSON.stringify(data); }
