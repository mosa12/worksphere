export function saveSession(access: string, refresh: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("ws_access", access);
  localStorage.setItem("ws_refresh", refresh);
}
export function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("ws_access");
  localStorage.removeItem("ws_refresh");
}
export function getAccess() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("ws_access");
}