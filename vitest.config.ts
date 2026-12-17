import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "core",
          root: "./packages/core",
          include: ["src/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        plugins: [react()],
        test: {
          name: "studio",
          root: "./apps/studio",
          include: ["src/**/*.test.{ts,tsx}"],
          environment: "node",
        },
      },
    ],
  },
});
