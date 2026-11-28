import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CartItem } from '../cart/cart-item.entity.js';
import { trace } from '../common/flow-trace.js';
import { computeTotals } from '../common/pricing.js';
import { Product } from '../products/product.entity.js';
import { OrderItem } from './order-item.entity.js';
import { Order } from './order.entity.js';

export const PAYMENT_METHODS = [
  { value: 'cod', label: 'Cash on delivery' },
  { value: 'card', label: 'Card (simulated, no payment is taken)' },
];

export interface CheckoutForm {
  fullName?: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  paymentMethod?: string;
}

export type FieldErrors = Record<string, string>;

/** Thrown inside the checkout transaction when the order cannot be placed. */
export class CheckoutError extends Error {}

@Injectable()
export class OrdersService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
  ) {}

  validate(form: CheckoutForm): FieldErrors {
    const errors: FieldErrors = {};
    if ((form.fullName ?? '').trim().length < 2) errors.fullName = 'Enter the name for this delivery.';
    if (!/^[+\d][\d\s\-()]{6,19}$/.test((form.phone ?? '').trim())) {
      errors.phone = 'Enter a phone number the courier can call (7 to 20 digits).';
    }
    if ((form.address ?? '').trim().length < 5) errors.address = 'Enter your street address.';
    if ((form.city ?? '').trim().length < 2) errors.city = 'Enter your city.';
    if (!PAYMENT_METHODS.some((m) => m.value === form.paymentMethod)) {
      errors.paymentMethod = 'Choose how you will pay.';
    }
    return errors;
  }

  /**
   * Turns the cart into an order. Stock is reserved with a conditional update inside one
   * transaction, so two buyers can never both take the last unit.
   */
  async placeOrder(userId: number, form: CheckoutForm): Promise<Order> {
    trace('SERVICE', `OrdersService.placeOrder(): user #${userId}, reserving stock in one transaction`);
    return this.dataSource.transaction(async (manager) => {
      const cartItems = await manager.find(CartItem, {
        where: { userId },
        relations: { product: true },
        order: { id: 'ASC' },
      });
      if (cartItems.length === 0) throw new CheckoutError('Your cart is empty.');

      for (const item of cartItems) {
        const result = await manager
          .createQueryBuilder()
          .update(Product)
          .set({ stock: () => `stock - ${Number(item.quantity)}` })
          .where('id = :id AND stock >= :qty', { id: item.productId, qty: item.quantity })
          .execute();

        if (!result.affected) {
          const fresh = await manager.findOne(Product, { where: { id: item.productId } });
          const left = fresh?.stock ?? 0;
          throw new CheckoutError(
            left > 0
              ? `Only ${left} of ${item.product.name} left. Update your cart to continue.`
              : `${item.product.name} just sold out. Remove it from your cart to continue.`,
          );
        }
      }

      const subtotal = cartItems.reduce((sum, i) => sum + i.product.priceCents * i.quantity, 0);
      const totals = computeTotals(subtotal);

      const order = manager.create(Order, {
        userId,
        status: 'placed',
        subtotalCents: totals.subtotalCents,
        shippingCents: totals.shippingCents,
        totalCents: totals.totalCents,
        fullName: (form.fullName ?? '').trim(),
        phone: (form.phone ?? '').trim(),
        address: (form.address ?? '').trim(),
        city: (form.city ?? '').trim(),
        postalCode: (form.postalCode ?? '').trim(),
        paymentMethod: form.paymentMethod!,
        items: cartItems.map((i) =>
          manager.create(OrderItem, {
            productId: i.productId,
            name: i.product.name,
            emoji: i.product.emoji,
            unitPriceCents: i.product.priceCents,
            quantity: i.quantity,
          }),
        ),
      });
      const saved = await manager.save(order);
      await manager.delete(CartItem, { userId });
      return saved;
    });
  }

  findForUser(id: number, userId: number) {
    return this.orders.findOne({ where: { id, userId }, relations: { items: true } });
  }
}
