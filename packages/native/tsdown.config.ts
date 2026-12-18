import { defineConfig } from "tsdown";

// Published build: ESM JavaScript and bundled typings in dist/. Not minified, so the
// "worklet" directives reach the app's Reanimated Babel plugin untouched.
export default defineConfig({
  entry: ["src/index.ts", "src/microphone.ts"],
  format: "esm",
  platform: "neutral",
  target: "es2022",
  dts: true,
  sourcemap: true,
  minify: false,
  clean: true,
  tsconfig: "tsconfig.json",
});
