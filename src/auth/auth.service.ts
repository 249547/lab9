import { Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import type { Request } from 'express';
import { UsersService } from '../users/users.service.js';
import type { User } from '../users/user.entity.js';

export type FieldErrors = Record<string, string>;
export type AuthResult = { user: User; errors?: undefined } | { user?: undefined; errors: FieldErrors };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class AuthService {
  constructor(private readonly users: UsersService) {}

  async signup(input: {
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }): Promise<AuthResult> {
    const name = (input.name ?? '').trim();
    const email = (input.email ?? '').trim().toLowerCase();
    const password = input.password ?? '';
    const errors: FieldErrors = {};

    if (name.length < 2) errors.name = 'Enter your name (at least 2 characters).';
    if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.';
    if (password.length < 8) errors.password = 'Use at least 8 characters for your password.';
    if (password !== (input.confirmPassword ?? '')) errors.confirmPassword = 'The passwords do not match.';
    if (!errors.email && (await this.users.findByEmail(email))) {
      errors.email = 'An account with this email already exists. Log in instead.';
    }
    if (Object.keys(errors).length) return { errors };

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.users.create({ name, email, passwordHash });
    return { user };
  }

  async login(input: { email?: string; password?: string }): Promise<AuthResult> {
    const email = (input.email ?? '').trim().toLowerCase();
    const password = input.password ?? '';
    const invalid: AuthResult = { errors: { form: 'Email or password is incorrect.' } };

    if (!email || !password) return invalid;
    const user = await this.users.findByEmail(email);
    if (!user) return invalid;
    if (!(await bcrypt.compare(password, user.passwordHash))) return invalid;
    return { user };
  }

  /** Starts a fresh session for the user (prevents session fixation). */
  startSession(req: Request, userId: number): Promise<void> {
    const returnTo = req.session.returnTo;
    return new Promise((resolve, reject) => {
      req.session.regenerate((err) => {
        if (err) return reject(err);
        req.session.userId = userId;
        if (returnTo) req.session.returnTo = returnTo;
        req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
      });
    });
  }

  endSession(req: Request): Promise<void> {
    return new Promise((resolve) => req.session.destroy(() => resolve()));
  }
}
