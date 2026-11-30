import { useEffect } from "react";
import { getAccessToken } from "@store/auth/authSession";
import { useAuthStore } from "@store/auth/authStore";

export function useAuthSession() {
  useEffect(() => {
    const renew = () => {
      if (document.visibilityState === "visible") {
        void Promise.resolve(getAccessToken()).catch(() => {});
      }
    };
    const sync = (event: StorageEvent) => {
      if (event.key === useAuthStore.persist.getOptions().name && event.newValue) {
        void useAuthStore.persist.rehydrate();
      }
    };

    renew();
    document.addEventListener("visibilitychange", renew);
    window.addEventListener("online", renew);
    window.addEventListener("storage", sync);
    return () => {
      document.removeEventListener("visibilitychange", renew);
      window.removeEventListener("online", renew);
      window.removeEventListener("storage", sync);
    };
  }, []);
}
