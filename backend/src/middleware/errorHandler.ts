import { Request, Response, NextFunction } from 'express';

interface HttpError extends Error {
  status?: number;
  statusCode?: number;
}

export function errorHandler(err: HttpError, _req: Request, res: Response, _next: NextFunction) {
  // express.json() rejects malformed bodies with a SyntaxError carrying the
  // raw payload; surface that as a client error instead of a 500.
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ message: 'Invalid JSON payload' });
    return;
  }

  const status = err.status ?? err.statusCode ?? 500;

  if (status >= 500) {
    console.error('[Error]', err.stack ?? err.message);
    res.status(500).json({ message: 'Internal server error' });
    return;
  }

  console.error(`[Error] ${status}`, err.message);
  res.status(status).json({ message: err.message || 'Request failed' });
}
