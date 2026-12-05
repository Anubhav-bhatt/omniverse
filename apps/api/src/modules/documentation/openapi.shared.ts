import { apiErrorResponseSchema } from "@originverse/validation";

/** Zod-native metadata (`.meta({ id })`) names the component; no prototype patching needed. */
export const ErrorResponse = apiErrorResponseSchema.meta({ id: "ErrorResponse" });

const errorContent = { "application/json": { schema: ErrorResponse } };

/** Error responses every endpoint can produce. */
export const standardErrorResponses = {
  429: { description: "Rate limit exceeded (`RATE_LIMITED`).", content: errorContent },
  500: { description: "Unexpected server error (`INTERNAL_ERROR`).", content: errorContent },
} as const;
