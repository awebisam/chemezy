import { defineConfig } from "vite";

export default defineConfig({
  // three.js is most of the bundle, so the default 500 kB warning always fires.
  build: { chunkSizeWarningLimit: 1500 },
  // While developing, Vite serves the game and passes API calls to the Rust server.
  server: { proxy: { "/api": "http://127.0.0.1:3000" } },
});
