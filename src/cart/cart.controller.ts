import { Body, Controller, Get, Post, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthGuard } from '../common/auth.guard.js';
import { flash, safePath } from '../common/flash.js';
import { trace } from '../common/flow-trace.js';
import { CartService } from './cart.service.js';
import { AddToCartDto } from './dto/add-to-cart.dto.js';
import { RemoveCartItemDto } from './dto/remove-cart-item.dto.js';
import { UpdateCartItemDto } from './dto/update-cart-item.dto.js';

@Controller('cart')
@UseGuards(AuthGuard)
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Get()
  async view(@Req() req: Request, @Res() res: Response) {
    const userId = req.session.userId;
    if (!userId) throw new UnauthorizedException();

    trace('CONTROLLER', 'CartController.view(): loading the cart');
    const cart = await this.cart.getCart(userId);
    res.render('cart', { title: 'Your cart', cart });
  }

  @Post('add')
  async add(@Body() dto: AddToCartDto, @Req() req: Request, @Res() res: Response) {
    const userId = req.session.userId;
    if (!userId) throw new UnauthorizedException();

    trace('CONTROLLER', `CartController.add(): product ${dto.productId} x ${dto.quantity ?? 1}`);
    const result = await this.cart.add(userId, dto.productId, dto.quantity ?? 1);
    flash(req, result.ok ? 'success' : 'error', result.message);
    res.redirect(safePath(dto.returnTo, '/cart'));
  }

  @Post('update')
  async update(@Body() dto: UpdateCartItemDto, @Req() req: Request, @Res() res: Response) {
    const userId = req.session.userId;
    if (!userId) throw new UnauthorizedException();

    trace('CONTROLLER', `CartController.update(): item ${dto.itemId} -> ${dto.quantity}`);
    // Scoped to userId, so a user can only change items in their own cart.
    const result = await this.cart.setQuantity(userId, dto.itemId, dto.quantity);
    flash(req, result.ok ? 'success' : 'error', result.message);
    res.redirect('/cart');
  }

  @Post('remove')
  async remove(@Body() dto: RemoveCartItemDto, @Req() req: Request, @Res() res: Response) {
    const userId = req.session.userId;
    if (!userId) throw new UnauthorizedException();

    trace('CONTROLLER', `CartController.remove(): item ${dto.itemId}`);
    // Scoped to userId, so a user can only remove items from their own cart.
    const result = await this.cart.remove(userId, dto.itemId);
    flash(req, result.ok ? 'success' : 'error', result.message);
    res.redirect('/cart');
  }
}
