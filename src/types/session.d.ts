import 'express-session';

declare module 'express-session' {
  interface SessionData {
    userId?: number;
    csrf?: string;
    returnTo?: string;
    flash?: { type: 'success' | 'error'; message: string }[];
  }
}
