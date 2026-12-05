import path from "node:path";

import type { NextConfig } from "next";

import { parsePublicEnv, parseServerEnv } from "./lib/env/schema";

// Fail the build (and `next dev`) immediately when the environment is invalid.
const publicEnv = parsePublicEnv(process.env);
parseServerEnv(process.env, publicEnv);

const isDevelopment = process.env.NODE_ENV === "development";
const apiOrigin = new URL(publicEnv.NEXT_PUBLIC_API_URL).origin;

/**
 * Baseline Content Security Policy. 'unsafe-inline' scripts are required by Next.js inline
 * bootstrap scripts and the pre-paint theme script while pages remain statically renderable;
 * moving to nonces or hashes is tracked in documentation/security.md.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${apiOrigin}${isDevelopment ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), browsing-topics=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isDevelopment
    ? []
    : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  // Container images use the self-contained server (NEXT_OUTPUT=standalone, see Dockerfile);
  // local and CI runs use `next start`, which does not support standalone output.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),
  // Trace files from the monorepo root so the standalone build includes workspace packages.
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  poweredByHeader: false,
  reactStrictMode: true,
  transpilePackages: ["@originverse/ui"],
  headers: () => Promise.resolve([{ source: "/:path*", headers: securityHeaders }]),
};

export default nextConfig;
