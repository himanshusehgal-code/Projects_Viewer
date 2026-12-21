const TOKEN_KEY = "business_suite_token";
const apiBase = String(window.BUSINESS_SUITE_CONFIG?.apiBase || "").replace(/\/$/, "");

export function getToken() { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || ""; }
export function setToken(token) { if (token) { localStorage.setItem(TOKEN_KEY, token); sessionStorage.removeItem(TOKEN_KEY); } else { localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY); } }
export function getApiBase() { return apiBase; }

export async function api(path, options = {}) {
  if (!apiBase || apiBase.includes("YOUR-WORKER-SUBDOMAIN")) throw new Error("API URL is not configured. Update web/js/config.js with your Worker URL.");
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let response;
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try { response = await fetch(`${apiBase}${path}`, { ...options, headers, mode: "cors", signal: controller.signal }); }
    finally { window.clearTimeout(timeout); }
  } catch (error) {
    if (error?.name === "AbortError") throw new Error("The server took too long to respond. Please try again.");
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
