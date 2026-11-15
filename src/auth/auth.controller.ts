import { Body, Controller, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { flash, takeReturnTo } from '../common/flash.js';
import { AuthService } from './auth.service.js';

@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('signup')
  signupPage(@Req() req: Request, @Res() res: Response) {
    if (req.session.userId) return res.redirect('/');
    res.render('signup', { title: 'Create your account', form: {}, errors: {} });
  }

  @Post('signup')
  async signup(@Req() req: Request, @Res() res: Response, @Body() body: Record<string, string>) {
    const result = await this.auth.signup(body);
    if (!result.user) {
      return res.status(400).render('signup', {
        title: 'Create your account',
        form: { name: body.name, email: body.email },
        errors: result.errors,
      });
    }
    await this.auth.startSession(req, result.user.id);
    flash(req, 'success', `Welcome, ${result.user.name}. Your account is ready.`);
    res.redirect(takeReturnTo(req));
  }

  @Get('login')
  loginPage(@Req() req: Request, @Res() res: Response) {
    if (req.session.userId) return res.redirect('/');
    res.render('login', { title: 'Log in', form: {}, errors: {} });
  }

  @Post('login')
  @HttpCode(200)
  async login(@Req() req: Request, @Res() res: Response, @Body() body: Record<string, string>) {
    const result = await this.auth.login(body);
    if (!result.user) {
      return res.status(401).render('login', {
        title: 'Log in',
        form: { email: body.email },
        errors: result.errors,
      });
    }
    await this.auth.startSession(req, result.user.id);
    flash(req, 'success', `Welcome back, ${result.user.name}.`);
    res.redirect(takeReturnTo(req));
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res() res: Response) {
    await this.auth.endSession(req);
    res.redirect('/');
  }
}
