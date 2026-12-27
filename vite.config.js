import { defineConfig } from "vite";
import { resolve } from "node:path";

// Serves the vanilla HTML/CSS/JS frontend and proxies /api to the local
// Java Spring Boot backend (default port 8000) during development.
export default defineConfig({
  root: "frontend",
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(__dirname, "frontend/index.html"),
        analyze: resolve(__dirname, "frontend/analyze.html"),
        history: resolve(__dirname, "frontend/history.html"),
        about: resolve(__dirname, "frontend/about.html"),
        technology: resolve(__dirname, "frontend/technology.html"),
        privacy: resolve(__dirname, "frontend/privacy.html"),
      },
    },
  },
});
