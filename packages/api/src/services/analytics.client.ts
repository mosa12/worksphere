export async function callAnalytics(path: string, init: RequestInit = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 3000);
  try {
    const res = await fetch(`${process.env.ANALYTICS_URL || "http://localhost:8000"}${path}`, {
      ...init,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env.ANALYTICS_TOKEN || "dev-analytics-token"}`,
        ...(init.headers || {}),
      },
      signal: ctrl.signal,
    });
    return { ok: res.ok, status: res.status, body: await res.json().catch(() => ({})) };
  } finally {
    clearTimeout(t);
  }
}