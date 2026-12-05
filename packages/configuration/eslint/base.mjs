import js from "@eslint/js";
import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript";
import { importX } from "eslint-plugin-import-x";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

/** Generated or third-party output that must never be linted. */
export const ignoredPaths = [
  "**/node_modules/**",
  "**/dist/**",
  "**/.next/**",
  "**/coverage/**",
  "**/generated/**",
  "**/playwright-report/**",
  "**/test-results/**",
  "**/next-env.d.ts",
];

/**
 * Strict, type-aware baseline shared by every workspace.
 *
 * @param {{ tsconfigRootDir: string }} options
 */
export function createBaseConfig({ tsconfigRootDir }) {
  return defineConfig(
    { ignores: ignoredPaths },
    js.configs.recommended,
    tseslint.configs.strictTypeChecked,
    tseslint.configs.stylisticTypeChecked,
    importX.flatConfigs.recommended,
    importX.flatConfigs.typescript,
    {
      languageOptions: {
        parserOptions: {
          projectService: true,
          tsconfigRootDir,
        },
      },
      settings: {
        "import-x/resolver-next": [createTypeScriptImportResolver({ alwaysTryTypes: true })],
      },
      rules: {
        eqeqeq: ["error", "always"],
        "no-console": "error",
        // With verbatimModuleSyntax, type-only imports must be top-level `import type` so that
        // no runtime import (and its side effects) is emitted for them.
        "@typescript-eslint/consistent-type-imports": [
          "error",
          { prefer: "type-imports", fixStyle: "separate-type-imports" },
        ],
        "@typescript-eslint/consistent-type-exports": "error",
        "@typescript-eslint/no-explicit-any": "error",
        "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
        "@typescript-eslint/no-unused-vars": [
          "error",
          { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
        ],
        // Import conventions and dependency hygiene.
        "import-x/no-cycle": ["error", { ignoreExternal: true }],
        "import-x/no-self-import": "error",
        "import-x/no-useless-path-segments": "error",
        "import-x/no-duplicates": "error",
        "import-x/consistent-type-specifier-style": ["error", "prefer-top-level"],
        "import-x/order": [
          "error",
          {
            groups: ["builtin", "external", "internal", ["parent", "sibling", "index"]],
            // external → workspace packages (@originverse/*) → app aliases (@/*) → relative
            pathGroups: [
              { pattern: "@originverse/**", group: "internal", position: "before" },
              { pattern: "@/**", group: "internal" },
            ],
            pathGroupsExcludedImportTypes: ["builtin"],
            "newlines-between": "always",
            alphabetize: { order: "asc", caseInsensitive: true },
          },
        ],
        // Workspaces must depend on each other through package entry points, never deep paths.
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                group: ["@originverse/*/src/*", "@originverse/*/dist/*"],
                message: "Import workspace packages through their public entry points.",
              },
              {
                group: ["**/apps/*/**"],
                message: "Packages and applications must not import application internals.",
              },
            ],
          },
        ],
      },
    },
    {
      files: ["**/*.{js,mjs,cjs}"],
      extends: [tseslint.configs.disableTypeChecked],
    },
    {
      // Tests assert on untyped JSON payloads (e.g. supertest's `response.body`).
      files: ["**/*.test.{ts,tsx}", "**/*.spec.ts", "**/tests/**/*.{ts,tsx}"],
      rules: {
        "@typescript-eslint/no-non-null-assertion": "off",
        "@typescript-eslint/no-unsafe-assignment": "off",
        "@typescript-eslint/no-unsafe-member-access": "off",
        "@typescript-eslint/no-unsafe-argument": "off",
        "@typescript-eslint/no-unsafe-call": "off",
      },
    },
  );
}
