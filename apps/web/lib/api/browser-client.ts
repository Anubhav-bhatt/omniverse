import { publicEnv } from "@/lib/env/public";

import { createApiClient } from "./client";

/** API client for Client Components (uses the public API address; subject to CORS). */
export const browserApiClient = createApiClient({ baseUrl: publicEnv.NEXT_PUBLIC_API_URL });
