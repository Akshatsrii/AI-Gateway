import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';

/** Validate req.body against a Zod schema and replace req.body with parsed data. */
export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }
    req.body = parsed.data;
    next();
  };
}

/** Validate req.query against a Zod schema. */
export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      next(parsed.error);
      return;
    }
    res.locals.validatedQuery = parsed.data;
    next();
  };
}
