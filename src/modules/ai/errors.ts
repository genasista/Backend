/**
 * AI module errors - lightweight wrappers for centralized error handling
 * These are caught by core/http/middleware/errorHandler.ts
 */

export class AIError extends Error {
  public statusCode: number;
  public retryable: boolean;

  constructor(message: string, statusCode: number = 500, retryable: boolean = true) {
    super(message);
    this.name = "AIError";
    this.statusCode = statusCode;
    this.retryable = retryable;
  }
}

export class TimeoutError extends AIError {
  constructor() {
    super("AI analysis timeout (30s exceeded)", 504, true);
    this.name = "TimeoutError";
  }
}

export class PythonAPIConnectionError extends AIError {
  constructor(message: string = "Failed to connect to Python API") {
    super(message, 503, true);
    this.name = "PythonAPIConnectionError";
  }
}