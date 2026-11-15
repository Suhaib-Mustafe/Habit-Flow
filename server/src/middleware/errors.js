export function notFound(_req, res) {
  res.status(404).json({ error: { message: 'Route not found', code: 'NOT_FOUND' } });
}

export function errorHandler(error, _req, res, _next) {
  console.error(error);
  const unavailableCodes = new Set([
    'ECONNREFUSED',
    'ECONNRESET',
    'EHOSTUNREACH',
    'ENETUNREACH',
    'ENOTFOUND',
    'EAI_AGAIN',
    'ETIMEDOUT',
  ]);
  if (unavailableCodes.has(error.code)) {
    return res.status(503).json({
      error: {
        message: 'Database is unreachable. Check the Neon endpoint and network access, then try again.',
        code: 'DATABASE_UNAVAILABLE',
      },
    });
  }
  const databaseStatuses = { '22P02': 400, '23503': 400, '23505': 409, '23514': 400 };
  const status = error.status || databaseStatuses[error.code] || 500;
  const code = error.status ? error.code : status === 409 ? 'CONFLICT' : status === 400 ? 'INVALID_INPUT' : 'INTERNAL_ERROR';
  res.status(status).json({
    error: {
      message: status === 500 ? 'An unexpected server error occurred' : error.message,
      code,
    },
  });
}

export function createError(message, status = 400, code = 'VALIDATION_ERROR') {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}
