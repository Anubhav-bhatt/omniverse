import { defineConfig } from "eslint/config";
import globals from "globals";

import { createBaseConfig } from "./base.mjs";

/**
 * Configuration for framework-agnostic React libraries (e.g. @originverse/ui).
 *
 * @param {{ tsconfigRootDir: string }} options
 */
export function createReactLibraryConfig(options) {
  return defineConfig(createBaseConfig(options), {
    languageOptions: { globals: { ...globals.browser } },
  });
}
