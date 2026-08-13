export class AppError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
  }
}

export class ValidationAppError extends AppError {
  issues: string[];

  constructor(message = "Invalid input.", issues: string[] = []) {
    super(message, "VALIDATION_ERROR", 422);
    this.name = "ValidationAppError";
    this.issues = issues;
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "You must be signed in to do that.") {
    super(message, "UNAUTHORIZED", 401);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You don't have permission to do that.") {
    super(message, "FORBIDDEN", 403);
    this.name = "ForbiddenError";
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Not found.") {
    super(message, "NOT_FOUND", 404);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends AppError {
  constructor(message = "This conflicts with the current state.") {
    super(message, "CONFLICT", 409);
    this.name = "ConflictError";
  }
}

export class AccountSuspendedError extends AppError {
  constructor(message = "Your account has been suspended. Contact support if you believe this is a mistake.") {
    super(message, "ACCOUNT_SUSPENDED", 403);
    this.name = "AccountSuspendedError";
  }
}

/** Narrows any thrown value down to a user-safe message for the UI. */
export function toErrorMessage(error: unknown): string {
  if (error instanceof AppError) return error.message;
  if (process.env.NODE_ENV !== "production") {
    console.error(error);
  }
  return "Something went wrong. Please try again.";
}
