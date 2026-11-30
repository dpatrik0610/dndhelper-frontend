import { useAuthStore } from "@store/auth/authStore";
import { decodeToken } from "@utils/decodeToken";

export function processToken(token: string) {
  const decoded = decodeToken(token);
  if (!decoded?.id || !decoded.username) throw new Error("Failed to decode token");

  useAuthStore.getState().setAuthData({
    token,
    id: decoded.id,
    username: decoded.username,
    roles: decoded.roles,
  });
}
