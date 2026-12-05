import "server-only";

import { serverEnv } from "@/lib/env/server";

import { createApiClient } from "./client";

/** API client for Server Components and Route Handlers (uses the internal API address). */
export const serverApiClient = createApiClient({ baseUrl: serverEnv.apiInternalUrl });
