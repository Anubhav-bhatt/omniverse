import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "validation",
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
});
