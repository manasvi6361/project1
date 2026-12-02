import { ZodError } from 'zod';

export class AppError extends Error {
  constructor(status, message, fields = undefined) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function formatZodError(err) {
  const fields = {};
  for (const issue of err.issues || []) {
    const key = issue.path?.length ? issue.path.join('.') : 'form';
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  const firstMessage = Object.values(fields)[0] || 'Validation failed.';
  return { message: firstMessage, fields };
}

export function validate(schema, target = 'body') {
  return (req, _res, next) => {
    try {
      req[target] = schema.parse(req[target]);
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const formatted = formatZodError(err);
        next(new AppError(400, formatted.message, formatted.fields));
        return;
      }
      next(err);
    }
  };
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    const body = { message: err.message };
    if (err.fields && Object.keys(err.fields).length > 0) {
      body.fields = err.fields;
    }
    return res.status(err.status).json(body);
  }

  if (err instanceof ZodError) {
    const formatted = formatZodError(err);
    return res.status(400).json(formatted);
  }

  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'Uploaded file exceeds the maximum allowed size.' });
  }

  if (err?.code === 'P2002') {
    return res.status(409).json({ message: 'A record with this unique value already exists.' });
  }

  if (err?.code === 'P2025') {
    return res.status(404).json({ message: 'Requested resource was not found.' });
  }

  if (process.env.NODE_ENV !== 'production') {
    console.error('[API Error]', err);
  }

  return res.status(500).json({
    message: 'An unexpected server error occurred.',
  });
}
