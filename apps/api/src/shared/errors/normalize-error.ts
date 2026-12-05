import { AppError } from "./app-error.js";

interface HttpErrorLike {
  status: number;
  type?: unknown;
}

function isHttpErrorLike(error: unknown): error is HttpErrorLike {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof error.status === "number" &&
    error.status >= 400 &&
    error.status < 600
  );
}

/**
 * Maps any thrown value to an AppError without leaking internal details.
 * Errors from Express/body-parser carry a `status` (and `type`); everything else becomes a 500.
 */
export function normalizeError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  if (isHttpErrorLike(error)) {
    switch (error.status) {
      case 400:
        return AppError.badRequest(
          error.type === "entity.parse.failed"
            ? "The request body is not valid JSON."
            : "The request could not be processed.",
          error,
        );
      case 404:
        return AppError.notFound();
      case 413:
        return AppError.payloadTooLarge(error);
      case 415:
        return AppError.unsupportedMediaType(error);
      default:
        if (error.status < 500) return AppError.badRequest(undefined, error);
    }
  }

  return AppError.internal(error);
}
