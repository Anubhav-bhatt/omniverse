#!/usr/bin/env node
/**
 * Creates local environment files from their committed templates, never overwriting existing
 * files. Usage: pnpm setup:env
 */
import { copyFileSync, existsSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const templates = [
  [".env.example", ".env"],
  ["apps/api/.env.example", "apps/api/.env"],
  ["apps/web/.env.example", "apps/web/.env.local"],
];

for (const [source, target] of templates) {
  if (existsSync(path.join(root, target))) {
    console.log(`• ${target} already exists — left unchanged`);
    continue;
  }
  copyFileSync(path.join(root, source), path.join(root, target));
  console.log(`✓ Created ${target} from ${source}`);
}
console.log("\nReview the generated files and replace placeholder passwords before first use.");
