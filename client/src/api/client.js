const BASE = import.meta.env.VITE_API_URL ?? "/api";

/**
 * Thin fetch wrapper. Throws Error with a user-presentable message so the
 * UI layer can render one generic <ErrorState/> for any failure.
 */
export async function api(path) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`);
  } catch {
    throw new Error("Network error — the API server is not reachable.");
  }

  let body = null;
  try {
    body = await res.json();
  } catch {
    /* non-JSON response */
  }

  if (!res.ok) {
    throw new Error(body?.error || `Request failed with status ${res.status}`);
  }
  return body?.data !== undefined ? body.data : body;
}
