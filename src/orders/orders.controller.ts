import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { CartService } from '../cart/cart.service.js';
import { AuthGuard } from '../common/auth.guard.js';
import { flash } from '../common/flash.js';
import { trace } from '../common/flow-trace.js';
import { CheckoutError, OrdersService, PAYMENT_METHODS } from './orders.service.js';
import type { CheckoutForm } from './orders.service.js';

@Controller()
@UseGuards(AuthGuard)
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly cart: CartService,
  ) {}

  @Get('checkout')
  async checkoutPage(@Req() req: Request, @Res() res: Response) {
    const userId = req.session.userId;
    if (!userId) throw new UnauthorizedException();

    const cart = await this.cart.getCart(userId);
    if (cart.isEmpty) {
      flash(req, 'error', 'Your cart is empty. Add something before checking out.');
      return res.redirect('/');
    }
    if (cart.hasStockIssue) {
      flash(req, 'error', 'Some items are no longer available in the quantity you chose. Update your cart.');
      return res.redirect('/cart');
    }
    res.render('checkout', {
      title: 'Checkout',
      cart,
      form: { paymentMethod: 'cod' },
      errors: {},
      paymentMethods: PAYMENT_METHODS,
    });
  }

  @Post('checkout')
  async checkout(@Body() body: CheckoutForm, @Req() req: Request, @Res() res: Response) {
    const userId = req.session.userId;
    if (!userId) throw new UnauthorizedException();

    trace('CONTROLLER', 'OrdersController.checkout(): validating delivery details');
    const errors = this.orders.validate(body);

    const rerender = async (status: number, formError?: string, fieldErrors = errors) =>
      res.status(status).render('checkout', {
        title: 'Checkout',
        cart: await this.cart.getCart(userId),
        form: body,
        errors: fieldErrors,
        formError,
        paymentMethods: PAYMENT_METHODS,
      });

    if (Object.keys(errors).length) return rerender(400);

    try {
      const order = await this.orders.placeOrder(userId, body);
      flash(req, 'success', 'Order placed. Thank you for shopping with us.');
      return res.redirect(`/orders/${order.id}`);
    } catch (err) {
      if (err instanceof CheckoutError) {
        const cart = await this.cart.getCart(userId);
        if (cart.isEmpty) return res.redirect('/');
        return rerender(409, err.message, {});
      }
      throw err;
    }
  }

  @Get('orders/:id')
  async confirmation(@Param('id', ParseIntPipe) id: number, @Req() req: Request, @Res() res: Response) {
    const userId = req.session.userId;
    if (!userId) throw new UnauthorizedException();

    const order = await this.orders.findForUser(id, userId);
    if (!order) throw new NotFoundException();
    // Authorization: only the user who placed the order can view it.
    if (order.userId !== userId) throw new ForbiddenException('You cannot view this order.');
    const method = PAYMENT_METHODS.find((m) => m.value === order.paymentMethod);
    res.render('order', {
      title: `Order #${order.id}`,
      order,
      paymentLabel: method?.label ?? order.paymentMethod,
    });
  }
}
