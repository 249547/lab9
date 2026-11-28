import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Request } from 'express';

export type Role = 'customer' | 'admin';

export const ROLES_KEY = 'roles';

/** Marks a controller or route as limited to the given roles. Read by RolesGuard. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/** Injects the logged-in user's id from the session into a handler argument. */
export const CurrentUserId = createParamDecorator((_data: unknown, ctx: ExecutionContext): number | undefined => {
  return ctx.switchToHttp().getRequest<Request>().session?.userId;
});
