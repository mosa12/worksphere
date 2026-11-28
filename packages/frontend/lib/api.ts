const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const access = typeof window !== "undefined" ? localStorage.getItem("ws_access") : null;
  const res = await fetch(`${BASE}/api/v1${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(access ? { authorization: `Bearer ${access}` } : {}),
      ...(init.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(body?.error?.message || "Request failed"), {
      status: res.status,
      body,
    });
  }
  return body as T;
}