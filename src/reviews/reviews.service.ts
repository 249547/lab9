import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../products/product.entity.js';
import { Review } from './review.entity.js';

export interface ReviewView {
  id: number;
  rating: number;
  comment: string;
  authorName: string;
  createdAt: Date;
}

export interface SaveReviewResult {
  ok: boolean;
  updated?: boolean;
  message?: string;
}

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review) private readonly reviews: Repository<Review>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
  ) {}

  async forProduct(productId: number): Promise<ReviewView[]> {
    const rows = await this.reviews.find({
      where: { productId },
      relations: { user: true },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    // Only the reviewer's name is exposed, never their email.
    return rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      authorName: r.user?.name ?? 'Customer',
      createdAt: r.createdAt,
    }));
  }

  /** Creates a review, or replaces the visitor's earlier review of the same product. */
  async save(
    userId: number,
    productId: number,
    input: { rating?: string | number; comment?: string },
  ): Promise<SaveReviewResult> {
    const rating = Number(input.rating);
    const comment = (input.comment ?? '').trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return { ok: false, message: 'Choose a rating from 1 to 5 stars.' };
    }
    if (comment.length < 3) return { ok: false, message: 'Write at least a few words about the product.' };
    if (comment.length > 1000) return { ok: false, message: 'Keep your review under 1,000 characters.' };
    if (!(await this.products.exists({ where: { id: productId } }))) {
      return { ok: false, message: 'That product no longer exists.' };
    }

    const existing = await this.reviews.findOne({ where: { productId, userId } });
    if (existing) {
      existing.rating = rating;
      existing.comment = comment;
      await this.reviews.save(existing);
      return { ok: true, updated: true };
    }
    await this.reviews.save(this.reviews.create({ productId, userId, rating, comment }));
    return { ok: true, updated: false };
  }
}
