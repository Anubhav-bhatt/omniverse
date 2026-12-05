import path from "node:path";

import baseConfig from "@originverse/configuration/prettier";

/** @type {import("prettier").Config} */
export default {
  ...baseConfig,
  // Tailwind v4 is configured in CSS: the class-sorting plugin reads the theme from this entry.
  tailwindStylesheet: path.join(import.meta.dirname, "apps/web/styles/globals.css"),
};
