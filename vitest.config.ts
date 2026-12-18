import { playwright } from "@vitest/browser-playwright";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The @mihawksolutions/* packages publish built files from dist/; inside this repo every test
// reads their source instead (the "mihawk-source" export condition), so nothing needs building.
// Vite's own defaults follow it (vite isn't a direct dependency here, so they are written out).
const source = {
  resolve: { conditions: ["mihawk-source", "module", "browser", "development|production"] },
  ssr: {
    resolve: { conditions: ["mihawk-source", "module", "node", "development|production"] },
  },
};

export default defineConfig({
  test: {
    projects: [
      {
        ...source,
        test: {
          name: "core",
          root: "./packages/core",
          include: ["src/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        ...source,
        plugins: [react()],
        test: {
          name: "studio",
          root: "./apps/studio",
          include: ["src/**/*.test.{ts,tsx}"],
          exclude: ["src/**/*.browser.test.tsx"],
          environment: "node",
        },
      },
      {
        // Real-browser tests: rendered frames and screenshots of the web components (Chromium via
        // Playwright). Reference screenshots are per platform (…-chromium-win32.png / -linux.png)
        // because rendering differs between operating systems. Local only, like mihawk-design.
        ...source,
        plugins: [react()],
        test: {
          name: "browser",
          root: "./packages/react",
          include: ["src/**/*.browser.test.tsx"],
          browser: {
            enabled: true,
            headless: true,
            // Audio starts without a click, so the microphone hook can be tested on a tone.
            provider: playwright({
              launchOptions: { args: ["--autoplay-policy=no-user-gesture-required"] },
            }),
            instances: [{ browser: "chromium", viewport: { width: 800, height: 600 } }],
            expect: {
              toMatchScreenshot: {
                comparatorName: "pixelmatch",
                comparatorOptions: { threshold: 0.1, allowedMismatchedPixelRatio: 0.001 },
              },
            },
          },
        },
      },
      {
        // The Studio in a real browser: its previews need canvas, WebGL and SVG filters. Extends
        // the Studio's own Vite config for its React and Tailwind plugins.
        extends: "./apps/studio/vite.config.ts",
        test: {
          name: "studio-browser",
          root: "./apps/studio",
          include: ["src/**/*.browser.test.tsx"],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium", viewport: { width: 1280, height: 800 } }],
          },
        },
      },
    ],
  },
});
