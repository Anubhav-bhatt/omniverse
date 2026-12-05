import "server-only";

import { publicEnv } from "./public";
import { parseServerEnv } from "./schema";

/** Server-only configuration. Importing this from a Client Component fails the build. */
export const serverEnv = parseServerEnv(process.env, publicEnv);
