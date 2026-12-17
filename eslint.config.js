import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/dist", "**/coverage", "**/node_modules", "**/.expo"] },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [js.configs.recommended, ...tseslint.configs.strict],
    languageOptions: {
      ecmaVersion: 2023,
      globals: { ...globals.browser },
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  {
    // core is pure TypeScript (concept §3.3): no UI or platform imports.
    files: ["packages/core/src/**/*.ts"],
    ignores: ["packages/core/src/**/__tests__/**"],
    languageOptions: { globals: {} },
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react-dom", "react-dom/*", "react-native", "react-native-*"],
              message: "@mihawksolutions/core must not depend on React or React Native.",
            },
            { group: ["@tauri-apps/*", "node:*"], message: "@mihawksolutions/core is pure TS." },
            {
              group: ["@mihawksolutions/*"],
              message: "@mihawksolutions/core must not import the other packages.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["*.config.{js,ts}", "**/*.config.{js,ts}"],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ["apps/native-preview/metro.config.js"],
    languageOptions: { sourceType: "commonjs" },
  },
  prettier,
);
