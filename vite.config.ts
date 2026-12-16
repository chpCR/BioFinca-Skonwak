import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    port: 8080,
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/*.local",
        "**/.git/**",
        "**/.temp/**",
        "**/*.zip",
      ],
    },
  },
  optimizeDeps: { exclude: ["@electric-sql/pglite"] },
  build: { target: "esnext" },
});
