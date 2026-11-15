import type { Request } from 'express';

/** Queue a one-time message that is shown on the next page render. */
export function flash(req: Request, type: 'success' | 'error', message: string) {
  (req.session.flash ??= []).push({ type, message });
}

/** Only allow redirects to paths on this site. */
export function safePath(value: unknown, fallback = '/'): string {
  if (
    typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.includes('\\')
  ) {
    return value;
  }
  return fallback;
}

/** Read and clear the path a visitor wanted before being sent to log in. */
export function takeReturnTo(req: Request): string {
  const target = safePath(req.session.returnTo);
  delete req.session.returnTo;
  return target;
}
