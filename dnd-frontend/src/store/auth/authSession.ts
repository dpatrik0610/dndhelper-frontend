import { authSessionRequest } from "@api/authSessionRequest";
import { useAuthStore } from "@store/auth/authStore";
import { decodeToken } from "@utils/decodeToken";
import { processToken } from "@utils/processToken";

const refreshBeforeExpiry = 60_000;
let pending: { token: string; request: Promise<string | null> } | undefined;

export function getAccessToken(): string | null | Promise<string | null> {
  const token = useAuthStore.getState().token;
  if (!token) return null;

  const claims = decodeToken(token);
  const expiresAt = (claims?.exp ?? 0) * 1000;
  const sessionId = claims?.sessionId;
  if (expiresAt > Date.now() + (sessionId ? refreshBeforeExpiry : 0)) return token;
  if (!sessionId) {
    useAuthStore.getState().logout();
    return null;
  }

  if (pending?.token === token) return pending.request;

  const currentSessionToken = () => {
    const current = useAuthStore.getState().token;
    return current && decodeToken(current)?.sessionId === sessionId ? current : null;
  };
  const request = authSessionRequest("refresh", undefined, sessionId)
    .then(async (response) => {
      if (useAuthStore.getState().token !== token) return currentSessionToken();
      if (response.status === 401) {
        useAuthStore.getState().logout();
        return null;
      }
      if (!response.ok) throw new Error("Could not renew your session. Try again.");

      const { token: renewed } = await response.json();
      if (useAuthStore.getState().token !== token) return currentSessionToken();
      if (typeof renewed !== "string" || decodeToken(renewed)?.sessionId !== sessionId) {
        throw new Error("The server returned an invalid session.");
      }
      processToken(renewed);
      return renewed;
    })
    .catch((error) => {
      if (useAuthStore.getState().token !== token) return currentSessionToken();
      if (expiresAt > Date.now()) return token;
      throw error;
    })
    .finally(() => {
      if (pending?.request === request) pending = undefined;
    });

  pending = { token, request };
  return request;
}

export async function revokeSession(token: string | null) {
  const sessionId = token && decodeToken(token)?.sessionId;
  if (!sessionId) return;
  if (pending?.token === token) await pending.request.catch(() => {});
  const response = await authSessionRequest("logout", undefined, sessionId);
  if (!response.ok) throw new Error("Could not end the server session.");
}

export async function getHubAccessToken() {
  return (await getAccessToken()) ?? "";
}
