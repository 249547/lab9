import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { trace } from '../common/flow-trace.js';
import { computeTotals, Totals } from '../common/pricing.js';
import { Product } from '../products/product.entity.js';
import { CartItem } from './cart-item.entity.js';

export interface CartLine {
  id: number;
  productId: number;
  name: string;
  emoji: string;
  color: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  stock: number;
}

export interface CartView extends Totals {
  lines: CartLine[];
  itemCount: number;
  isEmpty: boolean;
  /** Lines whose quantity exceeds what is currently in stock. */
  hasStockIssue: boolean;
}

export type CartResult = { ok: boolean; message: string };

const MAX_PER_LINE = 20;

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartItem) private readonly items: Repository<CartItem>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
  ) {}

  async count(userId: number): Promise<number> {
    const row = await this.items
      .createQueryBuilder('c')
      .select('COALESCE(SUM(c.quantity), 0)', 'total')
      .where('c.userId = :userId', { userId })
      .getRawOne<{ total: number }>();
    return Number(row?.total ?? 0);
  }

  async getCart(userId: number): Promise<CartView> {
    const rows = await this.items.find({
      where: { userId },
      relations: { product: true },
      order: { id: 'ASC' },
    });

    const lines: CartLine[] = rows.map((row) => ({
      id: row.id,
      productId: row.productId,
      name: row.product.name,
      emoji: row.product.emoji,
      color: row.product.color,
      unitPriceCents: row.product.priceCents,
      quantity: row.quantity,
      lineTotalCents: row.product.priceCents * row.quantity,
      stock: row.product.stock,
    }));

    const subtotal = lines.reduce((sum, l) => sum + l.lineTotalCents, 0);
    return {
      lines,
      ...computeTotals(subtotal),
      itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
      isEmpty: lines.length === 0,
      hasStockIssue: lines.some((l) => l.quantity > l.stock),
    };
  }

  async add(userId: number, productId: number, quantity: number): Promise<CartResult> {
    trace('SERVICE', `CartService.add(): user #${userId}, product ${productId}, quantity ${quantity}`);
    if (!Number.isInteger(productId)) return { ok: false, message: 'Choose a product to add.' };
    const qty = Number.isInteger(quantity) && quantity > 0 ? quantity : 1;

    const product = await this.products.findOne({ where: { id: productId } });
    if (!product) return { ok: false, message: 'That product no longer exists.' };
    if (product.stock < 1) return { ok: false, message: `${product.name} is out of stock.` };

    const limit = Math.min(product.stock, MAX_PER_LINE);
    const existing = await this.items.findOne({ where: { userId, productId } });
    const wanted = (existing?.quantity ?? 0) + qty;
    const finalQty = Math.min(wanted, limit);

    if (existing) {
      existing.quantity = finalQty;
      await this.items.save(existing);
    } else {
      await this.items.save(this.items.create({ userId, productId, quantity: finalQty }));
    }

    if (finalQty < wanted) {
      return { ok: true, message: `Added ${product.name}. Your cart now holds the most we can offer (${finalQty}).` };
    }
    return { ok: true, message: `${product.name} added to your cart.` };
  }

  async setQuantity(userId: number, itemId: number, quantity: number): Promise<CartResult> {
    const item = await this.items.findOne({ where: { id: itemId, userId }, relations: { product: true } });
    if (!item) return { ok: false, message: 'That item is not in your cart.' };

    if (!Number.isInteger(quantity)) return { ok: false, message: 'Enter a whole number for the quantity.' };
    if (quantity <= 0) {
      await this.items.remove(item);
      return { ok: true, message: `${item.product.name} removed from your cart.` };
    }

    const limit = Math.min(item.product.stock, MAX_PER_LINE);
    if (limit < 1) return { ok: false, message: `${item.product.name} is out of stock. Remove it to continue.` };

    item.quantity = Math.min(quantity, limit);
    await this.items.save(item);
    if (item.quantity < quantity) {
      return { ok: true, message: `Only ${limit} of ${item.product.name} available. Quantity set to ${limit}.` };
    }
    return { ok: true, message: 'Cart updated.' };
  }

  async remove(userId: number, itemId: number): Promise<CartResult> {
    const item = await this.items.findOne({ where: { id: itemId, userId }, relations: { product: true } });
    if (!item) return { ok: false, message: 'That item is not in your cart.' };
    await this.items.remove(item);
    return { ok: true, message: `${item.product.name} removed from your cart.` };
  }
}
