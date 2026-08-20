export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function sendError(res: import('express').Response, status: number, code: string, message: string) {
  return res.status(status).json({
    success: false,
    error: { code, message },
  });
}

export function sendSuccess<T>(res: import('express').Response, data: T, status = 200) {
  return res.status(status).json({ success: true, data });
}
