import { defineConfig, loadEnv, type ProxyOptions } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { VITE_API_BASE: apiBase } = loadEnv(mode, import.meta.dirname);
  const proxy = {
    "^/api/auth/session/(login|register|refresh|logout)$": {
      target: apiBase,
      secure: false,
      changeOrigin: true,
      bypass: (request) => {
        const origin = request.headers.origin;
        const host = request.headers.host;
        if (
          request.headers["x-refresh-session"] !== "1" ||
          (origin && origin !== `http://${host}` && origin !== `https://${host}`)
        )
          return false;
      },
      rewrite: (url: string) => url.replace("/api/auth/session/", "/auth/"),
    },
  } satisfies Record<string, ProxyOptions>;
  return {
    plugins: [
      // Experimental Rust port of React Compiler (oxc-transform-react).
      react({ compiler: true }),
      {
        name: "auth-session-worker",
        apply: "build",
        buildStart() {
          this.emitFile({
            type: "chunk",
            id: path.resolve(import.meta.dirname, "src/api/authSessionWorker.ts"),
            fileName: "auth-session-worker.js",
            preserveSignature: "strict",
          });
          this.emitFile({ type: "asset", fileName: ".assetsignore", source: "auth-session-worker.js\n" });
        },
      },
    ],
    resolve: {
      alias: {
        "@features": path.resolve(import.meta.dirname, "src/features"),
        "@components": path.resolve(import.meta.dirname, "src/components"),
        "@appTypes": path.resolve(import.meta.dirname, "src/types"),
        "@store": path.resolve(import.meta.dirname, "src/store"),
        "@utils": path.resolve(import.meta.dirname, "src/utils"),
        "@pages": path.resolve(import.meta.dirname, "src/pages"),
        "@services": path.resolve(import.meta.dirname, "src/services"),
        "@validations": path.resolve(import.meta.dirname, "src/validations"),
        "@styles": path.resolve(import.meta.dirname, "src/styles"),
        "@signalr": path.resolve(import.meta.dirname, "src/SignalR"),
        "@api": path.resolve(import.meta.dirname, "src/api"),
        "@hooks": path.resolve(import.meta.dirname, "src/hooks"),
        "@": path.resolve(import.meta.dirname, "src"),
      },
    },
    server: {
      host: "0.0.0.0",
      port: 3000,
      strictPort: true,
      proxy,
    },
    preview: { proxy },
  };
});
