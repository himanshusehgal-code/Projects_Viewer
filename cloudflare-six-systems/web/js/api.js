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

  // Prevent the sign-in screen from remaining on "Signing in…" indefinitely.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(`${apiBase}${path}`, {
      ...options,
      headers,
      mode: "cors",
      signal: controller.signal
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401 && path !== "/api/auth/login") setToken("");
      throw new Error(body.error || `Request failed (${response.status}).`);
    }
    return body;
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("The API request timed out after 20 seconds. Check Worker logs and D1 database status.");
    }
    if (error instanceof TypeError) {
      throw new Error("Cannot reach the API. Check Worker URL, CORS_ORIGINS and Cloudflare deployment status.");
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function jsonBody(data) { return JSON.stringify(data); }
