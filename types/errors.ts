export type AppErrorCode =
  | 'NETWORK'
  | 'TIMEOUT'
  | 'API_ERROR'
  | 'INVALID_RESPONSE'
  | 'PERMISSION_DENIED'
  | 'UNKNOWN';

export class AppError extends Error {
  public readonly code: AppErrorCode;
  public readonly cause?: unknown;

  constructor(code: AppErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.cause = cause;
  }
}

