import { defineConfig } from "eslint/config";
import globals from "globals";

import { createBaseConfig } from "./base.mjs";

/**
 * Configuration for Node.js services and libraries.
 *
 * @param {{ tsconfigRootDir: string }} options
 */
export function createNodeConfig(options) {
  return defineConfig(createBaseConfig(options), {
    languageOptions: { globals: { ...globals.node } },
  });
}
