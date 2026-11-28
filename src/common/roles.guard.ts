import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { UsersService } from '../users/users.service.js';
import { trace } from './flow-trace.js';
import { Role, ROLES_KEY } from './roles.decorator.js';

/**
 * STAGE 2: Guard (global).
 * Authorization by role. Routes without @Roles() are open to everyone this guard sees;
 * routes with @Roles('admin') need a logged-in user whose role matches.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) {
      trace('GUARD', 'RolesGuard (global): no role required, allowed');
      return true;
    }

    const userId = context.switchToHttp().getRequest<Request>().session?.userId;
    if (!userId) throw new UnauthorizedException();

    const user = await this.users.findById(userId);
    if (!user || !required.includes(user.role as Role)) {
      trace('GUARD', `RolesGuard (global): needs [${required}], user has "${user?.role}", denied`);
      throw new ForbiddenException('You do not have access to this page.');
    }
    trace('GUARD', `RolesGuard (global): needs [${required}], user is "${user.role}", allowed`);
    return true;
  }
}
