type SessionOperation = "login" | "register" | "refresh" | "logout";

export function authSessionRequest(operation: SessionOperation, body?: unknown, sessionId?: string) {
  const headers = new Headers({ "X-Refresh-Session": "1" });
  if (sessionId) headers.set("X-Session-Id", sessionId);
  if (body) headers.set("Content-Type", "application/json");
  const send = () => fetch(`/api/auth/session/${operation}`, {
    method: "POST",
    headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    credentials: "same-origin",
    keepalive: operation === "logout",
  });
  return globalThis.navigator?.locks
    ? navigator.locks.request("reforged-auth-session", send)
    : send();
}
