import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defaultClientConditions, defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 1430, strictPort: true },
  // Use the @mihawksolutions/* packages' source, not their published dist/ (no build needed).
  resolve: { conditions: ["mihawk-source", ...defaultClientConditions] },
});
