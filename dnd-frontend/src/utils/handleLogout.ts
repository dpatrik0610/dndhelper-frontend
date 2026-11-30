import { useAuthStore } from "@store/auth/authStore";
import { revokeSession } from "@store/auth/authSession";
import { useUiStore } from "@store/ui/uiStore";

export const handleLogout = () => {
  const token = useAuthStore.getState().token;
  // Let the centralized auth guard handle clearing stores; just clear auth + UI prefs here
  useAuthStore.getState().logout();
  useUiStore.getState().setSidebarTheme("sunset");
  void revokeSession(token).catch((error) => console.warn(error));
};
