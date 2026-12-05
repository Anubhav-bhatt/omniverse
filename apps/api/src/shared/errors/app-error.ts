import type { ApiErrorCode, ApiIssue } from "@originverse/types";

interface AppErrorOptions {
  issues?: ApiIssue[];
  cause?: unknown;
}

/**
 * An error whose code, HTTP status and message are safe to send to clients.
 * Anything thrown that is not an AppError is reported as a generic INTERNAL_ERROR.
 */
export class AppError extends Error {
  readonly code: ApiErrorCode;
  readonly statusCode: number;
  readonly issues: ApiIssue[] | undefined;

  constructor(code: ApiErrorCode, statusCode: number, message: string, options?: AppErrorOptions) {
    super(message, { cause: options?.cause });
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.issues = options?.issues;
  }

  static badRequest(message = "The request could not be processed.", cause?: unknown) {
    return new AppError("BAD_REQUEST", 400, message, { cause });
  }

  static validationFailed(issues: ApiIssue[]) {
    return new AppError("VALIDATION_FAILED", 400, "The request is invalid.", { issues });
  }

  static notFound(message = "The requested resource was not found.") {
    return new AppError("NOT_FOUND", 404, message);
  }

  static payloadTooLarge(cause?: unknown) {
    return new AppError("PAYLOAD_TOO_LARGE", 413, "The request body is too large.", { cause });
  }

  static unsupportedMediaType(cause?: unknown) {
    return new AppError(
      "UNSUPPORTED_MEDIA_TYPE",
      415,
      "The request content type or encoding is not supported.",
      { cause },
    );
  }

  static rateLimited() {
    return new AppError("RATE_LIMITED", 429, "Too many requests. Please retry later.");
  }

  static serviceUnavailable(message = "The service is temporarily unavailable.") {
    return new AppError("SERVICE_UNAVAILABLE", 503, message);
  }

  static internal(cause?: unknown) {
    return new AppError("INTERNAL_ERROR", 500, "An unexpected error occurred.", { cause });
  }
}
