import { Body, Controller, Get, Post, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthGuard } from '../common/auth.guard.js';
import { flash, safePath } from '../common/flash.js';
import { CartService } from './cart.service.js';

@Controller('cart')
@UseGuards(AuthGuard)
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  async view(@Req() req: Request, @Res() res: Response) {
    const userId = req.session.userId;
    if (!userId) throw new UnauthorizedException();

    const cart = await this.cart.getCart(userId);
    res.render('cart', { title: 'Your cart', cart });
  }

  @Post('add')
  async add(@Body() body: Record<string, string>, @Req() req: Request, @Res() res: Response) {
    const userId = req.session.userId;
    if (!userId) throw new UnauthorizedException();

    const result = await this.cart.add(userId, Number(body.productId), Number(body.quantity));
    flash(req, result.ok ? 'success' : 'error', result.message);
    res.redirect(safePath(body.returnTo, '/cart'));
  }

  @Post('update')
  async update(@Body() body: Record<string, string>, @Req() req: Request, @Res() res: Response) {
    const userId = req.session.userId;
    if (!userId) throw new UnauthorizedException();

    // Scoped to userId, so a user can only change items in their own cart.
    const result = await this.cart.setQuantity(userId, Number(body.itemId), Number(body.quantity));
    flash(req, result.ok ? 'success' : 'error', result.message);
    res.redirect('/cart');
  }

  @Post('remove')
  async remove(@Body() body: Record<string, string>, @Req() req: Request, @Res() res: Response) {
    const userId = req.session.userId;
    if (!userId) throw new UnauthorizedException();

    // Scoped to userId, so a user can only remove items from their own cart.
    const result = await this.cart.remove(userId, Number(body.itemId));
    flash(req, result.ok ? 'success' : 'error', result.message);
    res.redirect('/cart');
  }
}
