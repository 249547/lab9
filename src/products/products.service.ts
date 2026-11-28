import { randomBytes } from 'node:crypto';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { trace } from '../common/flow-trace.js';
import type { SortKey } from '../common/sort-key.pipe.js';
import { Review } from '../reviews/review.entity.js';
import { User } from '../users/user.entity.js';
import type { CreateProductDto } from './dto/create-product.dto.js';
import { Product } from './product.entity.js';
import { SEED_PRODUCTS, SEED_REVIEWERS, SEED_REVIEWS } from './seed-data.js';

export type { SortKey };

export interface ProductWithRating extends Product {
  avgRating: number | null;
  reviewCount: number;
}

@Injectable()
export class ProductsService implements OnModuleInit {
  private readonly logger = new Logger(ProductsService.name);

  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Review) private readonly reviews: Repository<Review>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  /** Fills an empty database with sample products and reviews on first start. */
  async onModuleInit() {
    if ((await this.products.count()) > 0) return;

    const saved = await this.products.save(SEED_PRODUCTS.map((p) => this.products.create(p)));

    // Reviewer accounts get a random password nobody knows, so they cannot be logged into.
    const reviewers = await this.users.save(
      await Promise.all(
        SEED_REVIEWERS.map(async (name, i) =>
          this.users.create({
            name,
            email: `reviewer${i + 1}@seed.invalid`,
            passwordHash: await bcrypt.hash(randomBytes(16).toString('hex'), 4),
          }),
        ),
      ),
    );

    await this.reviews.save(
      SEED_REVIEWS.map(([productIdx, reviewerIdx, rating, comment]) =>
        this.reviews.create({
          productId: saved[productIdx].id,
          userId: reviewers[reviewerIdx].id,
          rating,
          comment,
        }),
      ),
    );
    this.logger.log(`Seeded ${saved.length} products and ${SEED_REVIEWS.length} reviews`);
  }

  async categories(): Promise<string[]> {
    const rows = await this.products
      .createQueryBuilder('p')
      .select('DISTINCT p.category', 'category')
      .orderBy('p.category', 'ASC')
      .getRawMany<{ category: string }>();
    return rows.map((r) => r.category);
  }

  /** Adds a product (admin only; the controller enforces that). */
  create(dto: CreateProductDto) {
    trace('SERVICE', `ProductsService.create(): saving "${dto.name}"`);
    return this.products.save(
      this.products.create({
        name: dto.name,
        description: dto.description,
        priceCents: Math.round(dto.price * 100),
        category: dto.category,
        stock: dto.stock,
        emoji: dto.emoji,
        color: dto.color,
      }),
    );
  }

  async findAll(filters: { q?: string; category?: string; sort?: SortKey }): Promise<ProductWithRating[]> {
    trace('SERVICE', `ProductsService.findAll(): query ${JSON.stringify(filters)}`);
    const qb = this.products.createQueryBuilder('p');

    const q = filters.q?.trim();
    if (q) qb.andWhere('(p.name LIKE :q OR p.description LIKE :q)', { q: `%${q}%` });
    if (filters.category) qb.andWhere('p.category = :category', { category: filters.category });

    switch (filters.sort) {
      case 'price-asc':
        qb.orderBy('p.priceCents', 'ASC');
        break;
      case 'price-desc':
        qb.orderBy('p.priceCents', 'DESC');
        break;
      case 'name':
        qb.orderBy('p.name', 'ASC');
        break;
      default:
        qb.orderBy('p.id', 'ASC');
    }

    const list = await qb.getMany();
    const stats = await this.ratingStats();
    return list.map((p) => ({ ...p, ...(stats.get(p.id) ?? { avgRating: null, reviewCount: 0 }) }));
  }

  async findOne(id: number): Promise<ProductWithRating | null> {
    const product = await this.products.findOne({ where: { id } });
    if (!product) return null;
    const stats = await this.ratingStats(id);
    return { ...product, ...(stats.get(id) ?? { avgRating: null, reviewCount: 0 }) };
  }

  private async ratingStats(productId?: number) {
    const qb = this.reviews
      .createQueryBuilder('r')
      .select('r.productId', 'productId')
      .addSelect('AVG(r.rating)', 'avg')
      .addSelect('COUNT(*)', 'count')
      .groupBy('r.productId');
    if (productId) qb.where('r.productId = :productId', { productId });

    const rows = await qb.getRawMany<{ productId: number; avg: number; count: number }>();
    return new Map(
      rows.map((r) => [Number(r.productId), { avgRating: Number(r.avg), reviewCount: Number(r.count) }]),
    );
  }
}
