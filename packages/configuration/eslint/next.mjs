import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import { defineConfig } from "eslint/config";
import globals from "globals";

import { createBaseConfig } from "./base.mjs";

/**
 * Configuration for the Next.js web application.
 *
 * eslint-config-next supplies the React, React Hooks, jsx-a11y and Next.js rule sets.
 * Its own import plugin is left registered; import conventions are enforced by import-x.
 *
 * @param {{ tsconfigRootDir: string }} options
 */
export function createNextConfig(options) {
  return defineConfig(nextCoreWebVitals, createBaseConfig(options), {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    settings: { next: { rootDir: options.tsconfigRootDir } },
    rules: {
      // The frontend must reach data only through the documented REST API.
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "@prisma/client", message: "The web app must not access the database." },
            { name: "pg", message: "The web app must not access the database." },
          ],
          patterns: [
            {
              group: ["@originverse/api", "@originverse/api/*", "**/apps/api/**"],
              message: "The web app must call the API over HTTP, never import it.",
            },
            {
              group: ["@originverse/*/src/*", "@originverse/*/dist/*"],
              message: "Import workspace packages through their public entry points.",
            },
          ],
        },
      ],
    },
  });
}
